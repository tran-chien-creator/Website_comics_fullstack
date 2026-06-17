import Cart from "../../models/client-comic/cart.model.js";
import Comic from "../../models/admin-comic/comic.model.js";
import crypto from "crypto";
import { invalidateUserRecommendCache } from "../../modules/recommend/recommend.service.js";

const invalidateCartUserCache = (identity) => {
  if (identity?.type === "user" && identity.query?.user) {
    invalidateUserRecommendCache(identity.query.user);
  }
};

const toStr = (v) => String(v || "");
const toQty = (v) => Math.max(1, Number(v) || 1);
const itemComicId = (item) =>
  toStr(item?.comicId?._id || item?.comicId?.id || item?.comicId);
const normalizeComicId = (value) => toStr(value?._id || value?.id || value);

// Giới hạn thời gian giữ hàng
const HOLD_MINUTES = 100; //
const getExpireTime = () => {
  return new Date(Date.now() + HOLD_MINUTES * 60 * 1000); //
};

const generateGuestToken = () => crypto.randomBytes(12).toString("hex");

const getIdentity = (req, res) => {
  const uid = req.user?._id || req.user?.id;
  let guestToken = String(req.headers["x-guest-token"] || "").trim();

  // If no user and no guest token provided, generate one so each anonymous
  // tab/session gets its own cart instead of creating a document with user:null.
  if (!uid && !guestToken) {
    guestToken = generateGuestToken();
    // Expose the generated guest token to the client so it can reuse it.
    try {
      if (res && typeof res.setHeader === "function") {
        res.setHeader("x-guest-token", guestToken);
      }
    } catch (e) {
      // ignore
    }
  }

  if (uid) return { type: "user", query: { user: uid } };
  if (guestToken) return { type: "guest", query: { guestToken } };

  return null;
};
const ensureIdentity = (req, res) => {
  const identity = getIdentity(req, res);
  if (!identity) {
    res.status(400).json({ message: "Thiếu user hoặc guest token" });
    return null;
  }
  return identity;
};

const getOrCreateCart = async (identity) => {
  const query = identity.query;
  let cart = await Cart.findOne(query);
  if (cart) return cart;

  try {
    const newCart = new Cart({
      ...query,
      type: identity.type,
      items: [],
    });
    return await newCart.save();
  } catch (error) {
    if (error.code === 11000) {
      // Trường hợp cạnh tranh tạo cart hoặc chỉ mục cũ gây duplicate null
      cart = await Cart.findOne(query);
      if (cart) return cart;
    }
    throw error;
  }
};

const buildItem = (comic, qty, fallback = {}) => ({
  comicId: comic._id,
  quantity: toQty(qty),
  price: Number(comic.price ?? fallback.price ?? 0),
  name: comic.name || fallback.name || "",
  thumbnail: comic.thumbnail || fallback.thumbnail || "",
  reservedUntil: getExpireTime(),
});

const reserveHolding = async (comicId, qty) => {
  const id = normalizeComicId(comicId);
  const q = Number(qty) || 0;
  if (q <= 0 || !id) return true;
  const result = await Comic.updateOne(
    {
      _id: id,
      $expr: {
        $gte: [{ $subtract: ["$stock", { $ifNull: ["$holding", 0] }] }, q],
      },
    },
    { $inc: { holding: q } },
  );
  return result.modifiedCount > 0;
};

const releaseHolding = async (comicId, qty) => {
  const id = normalizeComicId(comicId);
  const q = Number(qty) || 0;
  if (q <= 0 || !id) return;
  try {
    // Dùng query update để tránh lỗi slugify từ Comic model.
    const dec = Math.max(0, q);
    await Comic.updateOne({ _id: id }, { $inc: { holding: -dec } });
    // Chặn holding xuống âm do thao tác trừ.
    await Comic.updateOne(
      { _id: id, holding: { $lt: 0 } },
      { $set: { holding: 0 } },
    );
  } catch (error) {
    console.error("releaseHolding error:", error);
  }
};

export const getCart = async (req, res) => {
  try {
    const identity = ensureIdentity(req, res);
    if (!identity) return;
    const cart = await Cart.findOne(identity.query).populate("items.comicId");
    if (!cart) return res.status(200).json({ items: [], totalPrice: 0 });
    return res.status(200).json(cart);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Lỗi lấy giỏ hàng", error: error.message });
  }
};

export const addToCart = async (req, res) => {
  const { comicId, quantity, price, name, thumbnail } = req.body;
  try {
    const identity = ensureIdentity(req, res);
    if (!identity) return;
    const cart = await getOrCreateCart(identity);
    const qty = toQty(quantity);
    const comic = await Comic.findById(comicId).select("name price thumbnail");
    if (!comic)
      return res.status(404).json({ message: "Không tìm thấy truyện" });

    const reserved = await reserveHolding(comic._id, qty);
    if (!reserved)
      return res
        .status(400)
        .json({ message: "Số lượng vượt quá số có thể bán" });

    const cid = toStr(comic._id);
    const idx = cart.items.findIndex((item) => itemComicId(item) === cid);
    if (idx > -1) {
      cart.items[idx].quantity += qty;
      cart.items[idx].reservedUntil = getExpireTime();
    } else {
      cart.items.push(buildItem(comic, qty, { price, name, thumbnail }));
    }
    await cart.save();
    invalidateCartUserCache(identity);
    const populated = await Cart.findById(cart._id).populate("items.comicId");
    return res.status(200).json(populated);
  } catch (error) {
    console.error("addToCart error:", error);
    return res
      .status(500)
      .json({ message: "Lỗi thêm vào giỏ hàng", error: error.message });
  }
};

export const updateQuantity = async (req, res) => {
  const { comicId, quantity } = req.body;
  try {
    const identity = ensureIdentity(req, res);
    if (!identity) return;
    const cart = await Cart.findOne(identity.query);
    if (!cart)
      return res.status(404).json({ message: "Không tìm thấy giỏ hàng" });

    const cid = toStr(comicId);
    const idx = cart.items.findIndex((item) => itemComicId(item) === cid);
    if (idx < 0)
      return res.status(404).json({ message: "Sản phẩm không có trong giỏ" });

    const oldQty = Number(cart.items[idx].quantity) || 1;
    const newQty = toQty(quantity);
    const delta = newQty - oldQty;
    if (delta > 0) {
      const reserved = await reserveHolding(cart.items[idx].comicId, delta);
      if (!reserved)
        return res
          .status(400)
          .json({ message: "Số lượng vượt quá số có thể bán" });
    } else if (delta < 0) {
      await releaseHolding(cart.items[idx].comicId, Math.abs(delta));
    }

    cart.items[idx].quantity = newQty;
    cart.items[idx].reservedUntil = getExpireTime();
    await cart.save();
    invalidateCartUserCache(identity);
    const populated = await Cart.findById(cart._id).populate("items.comicId");
    return res.status(200).json(populated);
  } catch (error) {
    console.error("updateQuantity error:", error);
    return res
      .status(500)
      .json({ message: "Lỗi cập nhật số lượng", error: error.message });
  }
};

export const removeFromCart = async (req, res) => {
  const { comicId } = req.params;
  try {
    const identity = ensureIdentity(req, res);
    if (!identity) return;
    const cart = await Cart.findOne(identity.query);
    if (!cart) return res.status(404).json({ message: "Giỏ hàng trống" });

    const cid = toStr(comicId);
    const oldItem = cart.items.find((item) => itemComicId(item) === cid);
    if (oldItem)
      await releaseHolding(oldItem.comicId, Number(oldItem.quantity) || 0);
    cart.items = cart.items.filter((item) => itemComicId(item) !== cid);

    await cart.save();
    invalidateCartUserCache(identity);
    const populated = await Cart.findById(cart._id).populate("items.comicId");
    return res.status(200).json(populated);
  } catch (error) {
    console.error("removeFromCart error:", error);
    return res
      .status(500)
      .json({ message: "Lỗi xóa sản phẩm", error: error.message });
  }
};

export const mergeCart = async (req, res) => {
  const { items } = req.body;
  try {
    const identity = ensureIdentity(req, res);
    if (!identity) return;
    const cart = await getOrCreateCart(identity);

    if (!Array.isArray(items) || items.length === 0) {
      const populated = await Cart.findById(cart._id).populate("items.comicId");
      return res.status(200).json(populated);
    }

    for (const localItem of items) {
      const incomingId =
        localItem?.comicId || localItem?.productId || localItem?.id;
      if (!incomingId) continue;
      const comic = await Comic.findById(incomingId).select(
        "name price thumbnail",
      );
      if (!comic) continue;
      const qty = toQty(localItem.quantity || localItem.qty);
      const reserved = await reserveHolding(comic._id, qty);
      if (!reserved) continue;

      const cid = toStr(comic._id);
      const idx = cart.items.findIndex((i) => itemComicId(i) === cid);
      if (idx > -1) cart.items[idx].quantity += qty;
      else cart.items.push(buildItem(comic, qty, localItem));
    }

    await cart.save();
    invalidateCartUserCache(identity);
    const populated = await Cart.findById(cart._id).populate("items.comicId");
    return res.status(200).json(populated);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Lỗi đồng bộ giỏ hàng", error: error.message });
  }
};

export const clearCart = async (req, res) => {
  try {
    const identity = ensureIdentity(req, res);
    if (!identity) return;
    const cart = await Cart.findOne(identity.query);
    if (!cart) return res.status(200).json({ items: [], totalPrice: 0 });

    for (const item of cart.items || []) {
      await releaseHolding(item.comicId, Number(item.quantity) || 0);
    }
    cart.items = [];
    await cart.save();
    invalidateCartUserCache(identity);
    const populated = await Cart.findById(cart._id).populate("items.comicId");
    return res.status(200).json(populated);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Lỗi xóa giỏ hàng", error: error.message });
  }
};

// Merge cart guest vào cart user khi login, sau đó xóa cart guest cũ
export const mergeGuestCartToUser = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) return res.status(401).json({ message: "Bạn chưa đăng nhập" });

    const guestToken = String(
      req.body?.guestToken || req.headers["x-guest-token"] || "",
    ).trim();
    if (!guestToken) {
      const current = await Cart.findOne({ user: userId }).populate(
        "items.comicId",
      );
      return res.status(200).json(current || { items: [], totalPrice: 0 });
    }

    const userCart = await getOrCreateCart({
      type: "user",
      query: { user: userId },
    });
    const guestCart = await Cart.findOne({ guestToken });

    if (
      !guestCart ||
      !Array.isArray(guestCart.items) ||
      guestCart.items.length === 0
    ) {
      await userCart.save();
      const current = await Cart.findById(userCart._id).populate(
        "items.comicId",
      );
      return res.status(200).json(current || { items: [], totalPrice: 0 });
    }

    for (const gItem of guestCart.items) {
      const cid = toStr(gItem.comicId);
      const idx = userCart.items.findIndex((item) => itemComicId(item) === cid);
      if (idx > -1) userCart.items[idx].quantity += Number(gItem.quantity) || 0;
      else userCart.items.push(gItem);
    }
    await userCart.save();
    await Cart.deleteOne({ _id: guestCart._id });
    invalidateUserRecommendCache(userId);
    const merged = await Cart.findById(userCart._id).populate("items.comicId");
    return res.status(200).json(merged || { items: [], totalPrice: 0 });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Lỗi merge giỏ guest", error: error.message });
  }
};
