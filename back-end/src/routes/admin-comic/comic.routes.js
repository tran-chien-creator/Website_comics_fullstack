import express from "express";
import {
  getAllComics,
  getComicById,
  createComic,
  updateComic,
  deleteComic,
  getVietNamComics,
  getNewComics,
  getColorComics,
  searchComics,
  getComicBySlug,
  updateView,
  getStockList,
  updateStockStatus,
  getStockById,
} from "../../controllers/admin-comic/comic.controller.js";
import upload from "../../middlewares/upload.middleware.js";

const router = express.Router();
router.get("/viet-nam", getVietNamComics);
router.get("/new", getNewComics);
router.get("/color", getColorComics);
router.get("/search", searchComics);
router.get("/stocks", getStockList);
router.get("/stocks/:id", getStockById);
router.patch("/stocks/:id/status", updateStockStatus);
router.get("/slug/:slug", getComicBySlug);
router.get("/", getAllComics);
router.post("/create", upload.single("thumbnail"), createComic);
router.put("/update/:id", upload.single("thumbnail"), updateComic);
router.patch("/update-views/:id", updateView);
router.delete("/:id", deleteComic);
router.get("/:id", getComicById);

export default router;
