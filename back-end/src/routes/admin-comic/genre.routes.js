import express from "express";
import {
  getAllGenres,
  getGenreById,
  createGenre,
  updateGenre,
  deleteGenre,
} from "../../controllers/admin-comic/genre.controller.js";

const router = express.Router();

router.get("/", getAllGenres);
router.post("/create", createGenre);
router.put("/update/:id", updateGenre);
router.delete("/:id", deleteGenre);
router.get("/:id", getGenreById);

export default router;
