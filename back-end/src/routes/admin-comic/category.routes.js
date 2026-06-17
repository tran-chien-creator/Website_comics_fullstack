import express from "express";
import {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getAllCategoriesWithStatus,
} from "../../controllers/admin-comic/category.controller.js";

const router = express.Router();

router.get("/", getAllCategories);
router.get("/all", getAllCategoriesWithStatus);
router.post("/create", createCategory);
router.put("/update/:id", updateCategory);
router.delete("/:id", deleteCategory);
router.get("/:id", getCategoryById);
export default router;
