import express from "express";
import {
  toggleFavorite,
  getFavorites,
  mergeFavorites,
  getComicsByIds,
} from "../../controllers/client-comic/favorite.controller.js";
import { protectedRoute } from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/toggle", protectedRoute, toggleFavorite);
router.get("/", protectedRoute, getFavorites);
router.post("/merge", protectedRoute, mergeFavorites);
router.post("/by-ids", getComicsByIds);

export default router;
