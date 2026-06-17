import express from "express";
import { importComics } from "../../controllers/admin-comic/comic-import.controller.js";
import { importUpload } from "../../middlewares/upload.middleware.js";

const router = express.Router();

router.post(
  "/import",
  importUpload.fields([
    { name: "file", maxCount: 1 },
    { name: "images", maxCount: 50 },
  ]),
  importComics,
);

export default router;
