import express from "express";
import {
  getTrendingController,
  getRecommendByUser,
  getRelatedByComic,
} from "./recommend.controller.js";

const router = express.Router();

// API trending
router.get("/trending", getTrendingController);

// API recommend theo user (NCF)
router.get("/user/:userId", getRecommendByUser);
router.get("/:userId", getRecommendByUser);

// API realtime related recommendation theo comicId
router.get("/related/:comicId", getRelatedByComic);

export default router;
