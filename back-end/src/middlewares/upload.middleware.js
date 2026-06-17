import fs from "fs";
import multer from "multer";
import path from "path";

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "src/public/uploads/images-comic");
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + path.extname(file.originalname);
    cb(null, uniqueName);
  },
});

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = "src/public/uploads/images-avatars";
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `avatar-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const importStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = "src/public/uploads";
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(
      file.originalname,
    )}`;
    cb(null, uniqueName);
  },
});

const allowedImageExtensions = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

const importFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (file.fieldname === "file") {
    if (ext !== ".xlsx") {
      cb(new Error("Chỉ chấp nhận file Excel định dạng .xlsx"));
      return;
    }

    cb(null, true);
    return;
  }

  if (file.fieldname === "images") {
    if (!allowedImageExtensions.includes(ext)) {
      cb(new Error("Chỉ chấp nhận ảnh .jpg, .jpeg, .png, .webp, .gif"));
      return;
    }

    cb(null, true);
    return;
  }

  cb(new Error("Trường file không hợp lệ."));
};

const upload = multer({ storage });

export const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Chỉ chấp nhận file ảnh"));
      return;
    }
    cb(null, true);
  },
});

export const importUpload = multer({
  storage: importStorage,
  fileFilter: importFileFilter,
  limits: { fileSize: 30 * 1024 * 1024 },
});

export default upload;
