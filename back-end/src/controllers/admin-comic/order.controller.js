export {
  calculateSpent6Months,
  getTier,
  syncUserTierById,
  syncAllUsersTiers,
} from "../../services/customerTier.service.js";
import Order from "../../models/admin-comic/order.model.js";
import Comic from "../../models/admin-comic/comic.model.js";
import Cart from "../../models/client-comic/cart.model.js";

export const createOrder = async (req, res) => {
  try {
    const {
      items,
      shippingAddress,
      shippingMethod,
      paymentMethod,
      subtotal,
      shippingFee,
      discount,
      total,
      couponCode,
    } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ message: "Giỏ hàng trống" });
    }

    // 1. CHECK & TRỪ STOCK
    for (const item of items) {
      const comic = await Comic.findById(item.comicId);

      if (!comic) {
        return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
      }

      if (comic.stock < item.quantity) {
        return res.status(400).json({
          message: `Sản phẩm ${comic.name} không đủ hàng`,
        });
      }

      // trừ stock + trừ holding
      comic.stock -= item.quantity;
      comic.holding = Math.max(0, (comic.holding || 0) - item.quantity);

      await comic.save();
    }

    // 2. TẠO ORDER
    const order = await Order.create({
      userId: req.user?._id || null,
      items,
      shippingAddress,
      shippingMethod,
      paymentMethod,
      subtotal,
      shippingFee,
      discount,
      total,
      couponCode,
    });

    // 3. CLEAR CART
    const userId = req.user?._id;
    const guestToken = req.headers["x-guest-token"];

    let query = {};
    if (userId) query = { user: userId };
    else if (guestToken) query = { guestToken };

    const cart = await Cart.findOne(query);

    if (cart) {
      cart.items = [];
      await cart.save();
    }

    res.status(201).json({
      message: "Đặt hàng thành công",
      order,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi server" });
  }
};

export const getOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate("userId", "name email");

    res.status(200).json({
      data: orders,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi server" });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // danh sách trạng thái hợp lệ
    const validStatuses = [
      "pending",
      "approved",
      "packing",
      "shipping",
      "completed",
      "cancelled",
    ];

    // check status hợp lệ
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        message: "Trạng thái không hợp lệ",
      });
    }

    // tìm order
    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        message: "Không tìm thấy đơn hàng",
      });
    }

    // (optional) chặn update nếu đã hoàn thành hoặc hủy
    if (["completed", "cancelled"].includes(order.status)) {
      return res.status(400).json({
        message: "Không thể cập nhật đơn hàng đã hoàn thành hoặc đã hủy",
      });
    }

    // update status
    order.status = status;
    await order.save();

    // Nếu đơn hàng hoàn thành và có userId, cập nhật tier
    if (status === "completed" && order.userId) {
      try {
        await syncUserTierById(order.userId);
      } catch (syncErr) {
        console.error("Lỗi cập nhật tier:", syncErr);
        // Không throw lỗi để không ảnh hưởng response
      }
    }

    return res.status(200).json({
      message: "Cập nhật trạng thái thành công",
      data: order,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "Lỗi server",
    });
  }
};
// Afmin
export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id)
      .populate("userId", "name email")
      .populate("items.comicId", "name thumbnail image");

    if (!order) {
      return res.status(404).json({
        message: "Không tìm thấy đơn hàng",
      });
    }

    res.status(200).json({
      data: order,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi server" });
  }
};

// Hàm xem chi tiết phía người dùng theo mã code của nanoid
export const getMyOrderDetail = async (req, res) => {
  try {
    const { orderCode } = req.params;

    const order = await Order.findOne({
      orderCode,
      userId: req.user._id,
    }).lean();

    if (!order) {
      return res.status(404).json({
        message: "Không tìm thấy đơn hàng",
      });
    }

    return res.status(200).json({
      order: {
        id: order.orderCode,
        _id: String(order._id),

        date: order.createdAt,
        updatedAt: order.updatedAt,

        items: order.items.map((item) => ({
          ...item,
          thumbnail: item.image,
        })),

        subtotal: order.subtotal,
        shippingFee: order.shippingFee,
        discount: order.discount,
        total: order.total,

        status: order.status,
        paymentMethod: order.paymentMethod,

        address: order.shippingAddress,
        note: order.shippingAddress?.note,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: error.message,
    });
  }
};
