import express from "express";
import {
  getAdminReviews,
  getAdminReviewById,
  updateReviewStatus,
  deleteReview,
} from "../../controllers/admin-comic/review.controller.js";

const router = express.Router();

router.get("/", getAdminReviews);
router.get("/:id", getAdminReviewById);
router.patch("/:id/status", updateReviewStatus);
router.delete("/:id", deleteReview);

export default router;
