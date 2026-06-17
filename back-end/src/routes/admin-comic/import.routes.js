import express from "express";
import {
  cancelImport,
  createImport,
  getImportById,
  listImports,
  updateImport,
  updateImportStatus,
  markCreated,
} from "../../controllers/admin-comic/import.controller.js";
import upload from "../../middlewares/upload.middleware.js";

const router = express.Router();

router.get("/", listImports);
router.get("/:id", getImportById);
router.post("/create", upload.single("thumbnail"), createImport);
router.put("/update/:id", upload.single("thumbnail"), updateImport);
router.patch("/:id/mark-created", markCreated);
router.patch("/status/:id", updateImportStatus);
router.patch("/cancel/:id", cancelImport);

export default router;
