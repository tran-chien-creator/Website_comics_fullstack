import express from "express";
import {
  getReviews,
  createReview,
  getMyReviews,
  getMyReviewById,
  updateMyReview,
  deleteMyReview,
} from "../../controllers/client-comic/review.controller.js";
import { protectedRoute } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// User protected routes (MUST be before /:comicId to avoid conflict)
router.get("/", protectedRoute, getMyReviews);
router.get("/detail/:id", protectedRoute, getMyReviewById);
router.put("/:id", protectedRoute, updateMyReview);
router.delete("/:id", protectedRoute, deleteMyReview);

// Public routes (specific comic reviews)
router.get("/:comicId", getReviews);

// Create review for specific comic
router.post("/:comicId", protectedRoute, createReview);

export default router;
