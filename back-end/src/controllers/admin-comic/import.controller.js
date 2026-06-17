import Comic from "../../models/admin-comic/comic.model.js";
import Import, {
  IMPORT_STATUS,
} from "../../models/admin-comic/import.model.js";

const STATUS_ORDER = {
  pending: 0,
  approved: 1,
  imported: 2,
  completed: 3,
  canceled: 4,
};

const ALLOWED_NEXT = {
  pending: ["approved", "imported", "completed", "canceled"],
  approved: ["imported", "completed", "canceled"],
  imported: ["completed", "canceled"],
  completed: [],
  canceled: [],
};

const mapImport = (doc) => {
  const c = doc.comic || {};
  const draft = doc.draftComic || {};
  const isNew = doc.importType === "new";
  const name = isNew
    ? draft.name || "Truyện mới"
    : c?.name || "Không rõ truyện";
  const thumbnail = isNew ? draft.thumbnail || "" : c?.thumbnail || "";
  return {
    id: String(doc._id),
    code: doc.code || "",
    comicId: c?._id ? String(c._id) : "",
    importType: doc.importType || "existing",
    name,
    thumbnail,
    quantity: doc.quantity,
    price: doc.importPrice,
    status: doc.status,
    importDate: doc.importDate || null,
    createdAt: doc.createdAt,
    completedAt: doc.completedAt || null,
    note: doc.note || "",
    createdBy: doc.createdBy || "Admin",
    draftComic: isNew ? draft : null,
    statusHistory: (doc.statusHistory || []).map((h) => ({
      status: h.status,
      time: h.time,
      actor: h.actor || "System",
    })),
  };
};

const toNumber = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const parseGenres = (genres) => {
  if (Array.isArray(genres))
    return genres.map((g) => String(g).trim()).filter(Boolean);
  if (typeof genres === "string") {
    return genres
      .split(",")
      .map((g) => g.trim())
      .filter(Boolean);
  }
  return [];
};

const pushStatusHistory = (doc, status, actor = "Admin") => {
  doc.statusHistory = Array.isArray(doc.statusHistory) ? doc.statusHistory : [];
  doc.statusHistory.push({ status, actor, time: new Date() });
};

export const listImports = async (_req, res) => {
  try {
    const data = await Import.find()
      .populate("comic", "name thumbnail")
      .sort({ createdAt: -1 });
    return res.status(200).json({ items: data.map(mapImport) });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getImportById = async (req, res) => {
  try {
    const doc = await Import.findById(req.params.id).populate(
      "comic",
      "name thumbnail",
    );
    if (!doc)
      return res.status(404).json({ message: "Không tìm thấy đơn nhập" });
    return res.status(200).json(mapImport(doc));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createImport = async (req, res) => {
  try {
    const {
      comicId,
      quantity,
      importPrice,
      note,
      importType,
      importDate,
      createdBy,
      name,
      category,
      genres,
      supplier,
      publisher,
      author,
      pages,
      age,
      language,
      size,
      weight,
      format,
      description,
    } = req.body;

    const type = importType === "new" ? "new" : "existing";
    const qty = Math.max(1, toNumber(quantity, 1));
    const price = Math.max(0, toNumber(importPrice, 0));
    const thumb = req.file ? `/uploads/images-comic/${req.file.filename}` : "";

    const payload = {
      quantity: qty,
      importPrice: price,
      note: note || "",
      status: "pending",
      importType: type,
      importDate: importDate ? new Date(importDate) : undefined,
      createdBy: createdBy || "Admin",
      statusHistory: [
        { status: "pending", actor: createdBy || "Admin", time: new Date() },
      ],
    };

    if (type === "existing") {
      if (!comicId) return res.status(400).json({ message: "Thiếu comicId" });
      const comic = await Comic.findById(comicId);
      if (!comic)
        return res.status(404).json({ message: "Không tìm thấy truyện" });
      payload.comic = comicId;
    } else {
      if (!String(name || "").trim()) {
        return res.status(400).json({ message: "Thiếu tên truyện mới" });
      }
      payload.draftComic = {
        name: String(name || "").trim(),
        thumbnail: thumb,
        category: String(category || "").trim(),
        genres: parseGenres(genres),
        supplier: String(supplier || "").trim(),
        publisher: String(publisher || "").trim(),
        author: String(author || "").trim(),
        pages: Math.max(0, toNumber(pages, 0)),
        age: String(age || "").trim(),
        language: String(language || "").trim(),
        size: String(size || "").trim(),
        weight: String(weight || "").trim(),
        format: String(format || "").trim(),
        description: String(description || "").trim(),
      };
    }

    const doc = await Import.create(payload);

    const saved = await Import.findById(doc._id).populate(
      "comic",
      "name thumbnail",
    );
    return res.status(201).json(mapImport(saved));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateImport = async (req, res) => {
  try {
    const {
      quantity,
      importPrice,
      note,
      importDate,
      name,
      supplier,
      category,
      genres,
      publisher,
      author,
      pages,
      age,
      language,
      size,
      weight,
      format,
      description,
    } = req.body;
    const doc = await Import.findById(req.params.id);
    if (!doc)
      return res.status(404).json({ message: "Không tìm thấy đơn nhập" });
    if (!["pending", "approved"].includes(doc.status)) {
      return res
        .status(400)
        .json({ message: "Chỉ sửa đơn ở trạng thái chờ/đã duyệt" });
    }

    if (quantity !== undefined)
      doc.quantity = Math.max(1, Number(quantity) || 1);
    if (importPrice !== undefined)
      doc.importPrice = Math.max(0, Number(importPrice) || 0);
    if (note !== undefined) doc.note = note;
    if (importDate !== undefined)
      doc.importDate = importDate ? new Date(importDate) : undefined;
    if (doc.importType === "new" && doc.draftComic) {
      if (name !== undefined) doc.draftComic.name = String(name).trim();
      if (supplier !== undefined)
        doc.draftComic.supplier = String(supplier).trim();
      if (category !== undefined)
        doc.draftComic.category = String(category).trim();
      if (genres !== undefined) doc.draftComic.genres = parseGenres(genres);
      if (publisher !== undefined)
        doc.draftComic.publisher = String(publisher).trim();
      if (author !== undefined) doc.draftComic.author = String(author).trim();
      if (pages !== undefined)
        doc.draftComic.pages = Math.max(0, toNumber(pages, 0));
      if (age !== undefined) doc.draftComic.age = String(age).trim();
      if (language !== undefined)
        doc.draftComic.language = String(language).trim();
      if (size !== undefined) doc.draftComic.size = String(size).trim();
      if (weight !== undefined) doc.draftComic.weight = String(weight).trim();
      if (format !== undefined) doc.draftComic.format = String(format).trim();
      if (description !== undefined) {
        doc.draftComic.description = String(description).trim();
      }
      if (req.file) {
        doc.draftComic.thumbnail = `/uploads/images-comic/${req.file.filename}`;
      }
    }

    await doc.save();
    const payload = await Import.findById(doc._id).populate(
      "comic",
      "name thumbnail",
    );
    return res.status(200).json(mapImport(payload));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateImportStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!IMPORT_STATUS.includes(status)) {
      return res.status(400).json({ message: "Trạng thái không hợp lệ" });
    }

    const doc = await Import.findById(req.params.id);
    if (!doc)
      return res.status(404).json({ message: "Không tìm thấy đơn nhập" });
    if (!ALLOWED_NEXT[doc.status]?.includes(status)) {
      return res
        .status(400)
        .json({ message: "Không thể chuyển trạng thái này" });
    }

    const wasCompleted = doc.status === "completed";
    doc.status = status;
    pushStatusHistory(doc, status, "Admin");
    if (status === "imported") doc.importedAt = new Date();
    if (status === "completed") doc.completedAt = new Date();
    await doc.save();

    if (!wasCompleted && status === "completed") {
      if (doc.importType === "existing" && doc.comic) {
        await Comic.updateOne(
          { _id: doc.comic },
          { $inc: { stock: Number(doc.quantity) || 0 } },
        );
      }
      // Với đơn "new": không tự tạo truyện khi hoàn thành.
      // Người dùng sẽ chủ động bấm "Thêm truyện vào hệ thống" tại trang chi tiết đơn.
    }

    const payload = await Import.findById(doc._id).populate(
      "comic",
      "name thumbnail",
    );
    return res.status(200).json(mapImport(payload));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const cancelImport = async (req, res) => {
  try {
    const doc = await Import.findById(req.params.id);
    if (!doc)
      return res.status(404).json({ message: "Không tìm thấy đơn nhập" });
    if (STATUS_ORDER[doc.status] > STATUS_ORDER.imported) {
      return res
        .status(400)
        .json({ message: "Đơn đã hoàn tất, không thể hủy" });
    }
    doc.status = "canceled";
    pushStatusHistory(doc, "canceled", "Admin");
    await doc.save();
    const payload = await Import.findById(doc._id).populate(
      "comic",
      "name thumbnail",
    );
    return res.status(200).json(mapImport(payload));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const markCreated = async (req, res) => {
  try {
    const { comicId } = req.body;

    const updated = await Import.findByIdAndUpdate(
      req.params.id,
      { createdComicId: comicId },
      { returnDocument: "after" },
    );

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: "Lỗi server" });
  }
};
