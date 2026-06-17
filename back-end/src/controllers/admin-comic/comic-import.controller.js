import fs from "fs";
import path from "path";
import XLSX from "xlsx";
import slugify from "slugify";
import Comic from "../../models/admin-comic/comic.model.js";
import Categories from "../../models/admin-comic/category.model.js";
import Genres from "../../models/admin-comic/genre.model.js";
import Suppliers from "../../models/admin-comic/supplier.model.js";

const normalizeHeader = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

const generateSlug = async (title, existingSlugSet) => {
  const baseSlug =
    slugify(title, { lower: true, strict: true }) || `comic-${Date.now()}`;
  let slug = baseSlug;
  let counter = 1;

  while (
    existingSlugSet.has(slug) ||
    (await Comic.exists({ slug, _id: { $exists: true } }))
  ) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  existingSlugSet.add(slug);
  return slug;
};

const buildRowData = (raw) => {
  const lowerCaseKeys = Object.keys(raw).reduce((acc, key) => {
    acc[normalizeHeader(key)] = raw[key];
    return acc;
  }, {});

  return {
    name: String(lowerCaseKeys.name || "").trim(),
    author: String(lowerCaseKeys.author || "").trim(),
    category: String(lowerCaseKeys.category || "").trim(),
    genres: String(lowerCaseKeys.genres || "").trim(),
    supplier: String(lowerCaseKeys.supplier || "").trim(),
    publisher: String(lowerCaseKeys.publisher || "").trim(),
    price: lowerCaseKeys.price,
    stock: lowerCaseKeys.stock,
    pages: lowerCaseKeys.pages,
    age: String(lowerCaseKeys.age || "").trim(),
    language: String(lowerCaseKeys.language || "").trim(),
    size: String(lowerCaseKeys.size || "").trim(),
    weight: String(lowerCaseKeys.weight || "").trim(),
    format: String(lowerCaseKeys.format || "").trim(),
    status: String(lowerCaseKeys.status || "selling").trim(),
    description: String(lowerCaseKeys.description || "").trim(),
    thumbnail: String(lowerCaseKeys.thumbnail || "").trim(),
  };
};

const parsePrice = (value) => {
  if (value === undefined || value === null || value === "") return 0;
  const numeric = String(value)
    .replace(/[^0-9.-]+/g, "")
    .trim();
  const parsed = Number(numeric);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const parseNumber = (value) => {
  if (value === undefined || value === null || value === "") return 0;
  const numeric = Number(value);
  return Number.isNaN(numeric) ? 0 : numeric;
};

export const importComics = async (req, res) => {
  const uploadedFiles = req.files || {};
  const excelFiles = uploadedFiles.file || [];
  const imageFiles = uploadedFiles.images || [];

  if (excelFiles.length === 0) {
    return res
      .status(400)
      .json({ message: "Vui lòng upload file Excel (.xlsx)." });
  }

  if (imageFiles.length === 0) {
    return res
      .status(400)
      .json({ message: "Vui lòng upload ít nhất một file ảnh." });
  }

  const excelPath = excelFiles[0].path;
  const imageLookup = new Map(
    imageFiles.map((file) => [file.originalname.toLowerCase(), file]),
  );

  let rawRows = [];
  try {
    const workbook = XLSX.readFile(excelPath, { cellDates: true });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      throw new Error("Không tìm thấy sheet trong file Excel.");
    }
    rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
      defval: "",
    });
  } catch (error) {
    console.error("Excel parse error:", error.message);
    return res.status(400).json({
      message: "Không thể đọc file Excel. Vui lòng kiểm tra định dạng.",
    });
  }

  // Preload all lookups
  const [allCategories, allGenres, allSuppliers] = await Promise.all([
    Categories.find().select("_id name code"),
    Genres.find().select("_id name code"),
    Suppliers.find().select("_id name code"),
  ]);

  const categoryMap = new Map(
    allCategories.map((c) => [c.name.toLowerCase(), c._id]),
  );
  const genreMap = new Map(allGenres.map((g) => [g.name.toLowerCase(), g._id]));
  const supplierMap = new Map(
    allSuppliers.map((s) => [s.name.toLowerCase(), s._id]),
  );

  const errors = [];
  const documents = [];
  const uniqueNames = new Set();

  rawRows.forEach((raw, index) => {
    const rowNumber = index + 2;
    const {
      name,
      author,
      category,
      genres,
      supplier,
      publisher,
      price,
      stock,
      pages,
      age,
      language,
      size,
      weight,
      format,
      status,
      description,
      thumbnail,
    } = buildRowData(raw);

    if (!name) {
      errors.push({ row: rowNumber, message: "Thiếu name (tên truyện)" });
      return;
    }

    if (!thumbnail) {
      errors.push({
        row: rowNumber,
        name,
        message: "Thiếu thumbnail (tên file ảnh)",
      });
      return;
    }

    const imageFile = imageLookup.get(thumbnail.toLowerCase());
    if (!imageFile) {
      errors.push({
        row: rowNumber,
        name,
        message: `Không tìm thấy ảnh '${thumbnail}' đã upload.`,
      });
      return;
    }

    if (uniqueNames.has(name.toLowerCase())) {
      errors.push({
        row: rowNumber,
        name,
        message: "Trùng tên truyện trong file Excel.",
      });
      return;
    }

    uniqueNames.add(name.toLowerCase());

    // Validate status
    const validStatuses = ["selling", "hidden", "out_of_stock"];
    if (!validStatuses.includes(status)) {
      errors.push({
        row: rowNumber,
        name,
        message: `Status không hợp lệ: '${status}'. Phải là: selling, hidden, out_of_stock.`,
      });
      return;
    }

    // Lookup category
    const categoryId = category
      ? categoryMap.get(category.toLowerCase())
      : null;
    if (category && !categoryId) {
      errors.push({
        row: rowNumber,
        name,
        message: `Danh mục '${category}' không tồn tại trong hệ thống.`,
      });
      return;
    }

    // Lookup genres (comma-separated)
    const genreIds = [];
    if (genres) {
      const genreNames = genres.split(",").map((g) => g.trim().toLowerCase());
      for (const genreName of genreNames) {
        const genreId = genreMap.get(genreName);
        if (!genreId) {
          errors.push({
            row: rowNumber,
            name,
            message: `Thể loại '${genreName}' không tồn tại trong hệ thống.`,
          });
          return;
        }
        genreIds.push(genreId);
      }
    }

    // Lookup supplier
    const supplierId = supplier
      ? supplierMap.get(supplier.toLowerCase())
      : null;
    if (supplier && !supplierId) {
      errors.push({
        row: rowNumber,
        name,
        message: `Nhà cung cấp '${supplier}' không tồn tại trong hệ thống.`,
      });
      return;
    }

    documents.push({
      name,
      author,
      category: categoryId || undefined,
      genres: genreIds.length > 0 ? genreIds : undefined,
      supplier: supplierId || undefined,
      publisher,
      price: parsePrice(price),
      stock: parseNumber(stock),
      pages: parseNumber(pages),
      age,
      language: language || "Tiếng Việt",
      size,
      weight,
      format,
      status: status || "selling",
      description,
      image: `/uploads/${imageFile.filename}`,
      thumbnail: `/uploads/${imageFile.filename}`,
    });
  });

  if (documents.length === 0) {
    return res.status(400).json({
      successCount: 0,
      errorCount: errors.length,
      errors,
    });
  }

  try {
    const existingNames = await Comic.find(
      { name: { $in: documents.map((doc) => doc.name) } },
      { name: 1 },
    );

    const existingNameSet = new Set(
      existingNames.map((comic) => comic.name.toLowerCase()),
    );
    const filteredDocs = documents.filter((doc, index) => {
      if (existingNameSet.has(doc.name.toLowerCase())) {
        errors.push({
          row: index + 2,
          name: doc.name,
          message: `Tên truyện đã tồn tại trong cơ sở dữ liệu: '${doc.name}'`,
        });
        return false;
      }
      return true;
    });

    if (filteredDocs.length === 0) {
      return res.status(400).json({
        successCount: 0,
        errorCount: errors.length,
        errors,
      });
    }

    const slugSet = new Set();
    for (const doc of filteredDocs) {
      doc.slug = await generateSlug(doc.name, slugSet);
    }

    const insertedComics = await Comic.insertMany(filteredDocs, {
      ordered: false,
    });

    return res.json({
      successCount: insertedComics.length,
      errorCount: errors.length,
      errors,
    });
  } catch (error) {
    console.error("Import comics error:", error);

    if (error.name === "BulkWriteError" || error.code === 11000) {
      const bulkErrors = (error.writeErrors || []).map((writeError) => ({
        row: null,
        message: writeError.errmsg || "Lỗi khi insert",
      }));

      return res.status(400).json({
        successCount: error.insertedDocs?.length || 0,
        errorCount: errors.length + bulkErrors.length,
        errors: [...errors, ...bulkErrors],
      });
    }

    return res.status(500).json({
      message: "Lỗi server khi import truyện.",
    });
  } finally {
    try {
      if (fs.existsSync(excelPath)) {
        fs.unlinkSync(excelPath);
      }
    } catch (unlinkError) {
      console.warn("Không xóa được file Excel tạm:", unlinkError.message);
    }
  }
};
