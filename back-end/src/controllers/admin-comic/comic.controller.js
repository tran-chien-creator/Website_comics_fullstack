import mongoose from "mongoose";
import Comic from "../../models/admin-comic/comic.model.js";
import Category from "../../models/admin-comic/category.model.js";
import fs from "fs";
import path from "path";
import Cart from "../../models/client-comic/cart.model.js";

// Lấy tất cả truyện
export const getAllComics = async (req, res) => {
  try {
    const data = await Comic.find()
      .populate("category", "name")
      .populate("genres", "name")
      .sort({ createdAt: -1 });

    res.json(data);
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Lấy truyện theo ID
export const getComicById = async (req, res) => {
  try {
    const data = await Comic.findById(req.params.id)
      .populate("category", "name")
      .populate("genres", "name")
      .populate("supplier", "name");

    if (!data) return res.status(404).json({ message: "Comic not found" });

    res.json(data);
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Tạo truyện
export const createComic = async (req, res) => {
  try {
    console.log("Body nhận được:", req.body);
    console.log("File nhận được:", req.file);

    const { name } = req.body;

    const existing = await Comic.findOne({
      name: { $regex: `^${name.trim()}$`, $options: "i" },
    });

    if (existing)
      return res.status(400).json({ message: "Tên truyện đã tồn tại!" });

    const data = { ...req.body };

    if (req.file) {
      data.thumbnail = `/uploads/images-comic/${req.file.filename}`;
    }

    const newComic = new Comic(data);
    await newComic.save();

    res.json(newComic);
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Cập nhật truyện
export const updateComic = async (req, res) => {
  try {
    const comic = await Comic.findById(req.params.id);
    if (!comic) return res.status(404).json({ message: "Comic not found" });

    // Nếu upload file mới thì xóa file cũ (nếu có)
    if (req.file) {
      if (comic.thumbnail) {
        const oldPath = path.join(
          process.cwd(),
          "src",
          "public",
          comic.thumbnail,
        );
        if (fs.existsSync(oldPath)) {
          try {
            await fs.promises.unlink(oldPath);
            console.log("Đã xóa file cũ:", oldPath);
          } catch (err) {
            console.warn("Không xóa được ảnh cũ:", err.message);
          }
        }
      }
      comic.thumbnail = `/uploads/images-comic/${req.file.filename}`;
    }

    // Gán các field khác, bỏ qua thumbnail nếu frontend gửi rỗng
    const { thumbnail, ...rest } = req.body;
    for (const key in rest) {
      // Nếu field không rỗng, gán
      if (rest[key] !== "") comic[key] = rest[key];
    }

    await comic.save();
    res.json(comic);
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Xóa truyện
export const deleteComic = async (req, res) => {
  try {
    const comic = await Comic.findById(req.params.id);
    if (!comic) return res.status(404).json({ message: "Comic not found" });

    // Xóa file ảnh nếu có
    if (comic.thumbnail) {
      const filePath = path.join(process.cwd(), "public", comic.thumbnail);
      fs.unlink(filePath, (err) => {
        if (err) console.warn("Không xóa được ảnh:", err.message);
      });
    }

    await Comic.findByIdAndDelete(req.params.id);
    res.json({ message: "Comic deleted successfully" });
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Lấy truyện theo danh mục Việt Nam
export const getVietNamComics = async (req, res) => {
  try {
    const limit = Number(req.query.limit || 8);

    const vietNamCategory = await Category.findOne({
      name: { $regex: "^Truyện Việt Nam$", $options: "i" },
    });

    if (!vietNamCategory) {
      return res.json([]);
    }

    const data = await Comic.find({
      category: vietNamCategory._id,
      status: "selling",
    })
      .populate("category", "name")
      .populate("genres", "name")
      .sort({ createdAt: -1 })
      .limit(limit);

    res.json(data);
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Lấy truyện theo date tạo gần nhất
export const getNewComics = async (req, res) => {
  try {
    const limit = Number(req.query.limit || 16);

    const data = await Comic.find({
      status: "selling",
    })
      .populate("category", "name")
      .populate("genres", "name")
      .sort({ createdAt: -1 })
      .limit(limit);

    res.json(data);
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Lấy truyện có tên chứa "Truyện Màu"
export const getColorComics = async (req, res) => {
  try {
    const limit = Number(req.query.limit || 8);

    const data = await Comic.find({
      name: { $regex: "Truyện Màu", $options: "i" },
      status: "selling",
    })
      .populate("category", "name")
      .populate("genres", "name")
      .sort({ createdAt: -1 })
      .limit(limit);

    res.json(data);
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Tìm kiếm truyện
export const searchComics = async (req, res) => {
  try {
    const raw = String(req.query.keyword ?? "").trim();
    if (!raw) {
      return res.json([]);
    }

    const escaped = raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const data = await Comic.find({
      name: { $regex: escaped, $options: "i" },
    })
      .populate("category", "name")
      .populate("genres", "name")
      .sort({ createdAt: -1 })
      .limit(20);

    res.json(data);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: error.message });
  }
};

// Chi tiết truyện
export const getComicBySlug = async (req, res) => {
  try {
    const slugValue = String(req.params.slug || "").trim();

    let comic = await Comic.findOne({ slug: slugValue })
      .populate("category", "name slug")
      .populate("genres", "name slug")
      .populate("supplier", "name");

    if (!comic && mongoose.Types.ObjectId.isValid(slugValue)) {
      comic = await Comic.findById(slugValue)
        .populate("category", "name slug")
        .populate("genres", "name slug")
        .populate("supplier", "name");
    }

    if (!comic) {
      return res.status(404).json({
        message: "Không tìm thấy truyện",
      });
    }

    res.json(comic);
  } catch (err) {
    console.error("Comic detail error:", err.message);
    res.status(500).json({
      message: "Lỗi server",
    });
  }
};

// Cập nhật view truyện
export const updateView = async (req, res) => {
  try {
    const { id } = req.params;
    const comic = await Comic.findByIdAndUpdate(
      id,
      { $inc: { views: 1 } },
      { returnDocument: "after" },
    );
    res.status(200).json(comic);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Danh sách tồn kho cho admin
export const getStockList = async (_req, res) => {
  try {
    const comics = await Comic.find()
      .sort({ createdAt: -1 })
      .select("code name thumbnail stock holding price status");

    // Fallback holding theo giỏ hàng nếu field holding chưa đồng bộ dữ liệu cũ
    const carts = await Cart.find().select("items");
    const holdingMap = new Map();
    carts.forEach((cart) => {
      (cart.items || []).forEach((item) => {
        const id = String(item.comicId);
        const q = Number(item.quantity) || 0;
        holdingMap.set(id, (holdingMap.get(id) || 0) + q);
      });
    });

    const payload = comics.map((c) => {
      const fallbackHolding = holdingMap.get(String(c._id)) || 0;
      const holding = Number(c.holding ?? fallbackHolding ?? 0);
      const stock = Number(c.stock || 0);
      return {
        id: String(c._id),
        code: c.code || "",
        name: c.name || "",
        thumbnail: c.thumbnail || "",
        stock,
        holding,
        canSell: Math.max(0, stock - holding),
        price: Number(c.price || 0),
        status: c.status,
      };
    });

    return res.status(200).json({ items: payload });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateStockStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const allowed = ["selling", "hidden", "out_of_stock"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Trạng thái không hợp lệ" });
    }

    const comic = await Comic.findById(id);
    if (!comic)
      return res.status(404).json({ message: "Không tìm thấy truyện" });
    comic.status = status;
    await comic.save();

    return res.status(200).json({
      id: String(comic._id),
      status: comic.status,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
export const getStockById = async (req, res) => {
  try {
    const { id } = req.params;

    const comic = await Comic.findById(id).populate("supplier");

    if (!comic) {
      return res.status(404).json({
        message: "Không tìm thấy truyện",
      });
    }

    return res.json({
      id: comic._id,
      name: comic.name,
      stock: comic.stock,
      price: comic.price,
      supplier: comic.supplier?.name,
      thumbnail: comic.thumbnail,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Lỗi server",
      error: error.message,
    });
  }
};
