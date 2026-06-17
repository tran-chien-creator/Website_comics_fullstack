import express from "express";
import {
  getCart,
  addToCart,
  updateQuantity,
  removeFromCart,
  mergeCart,
  clearCart,
  mergeGuestCartToUser,
} from "../../controllers/client-comic/cart.controller.js";
import { optionalAuth } from "../../middlewares/optionalAuth.middleware.js";
import { protectedRoute } from "../../middlewares/auth.middleware.js";
const router = express.Router();

router.get("/", optionalAuth, getCart);
router.post("/add", optionalAuth, addToCart);
router.post("/merge", optionalAuth, mergeCart);
router.put("/update", optionalAuth, updateQuantity);
router.delete("/remove/:comicId", optionalAuth, removeFromCart);
router.delete("/clear", optionalAuth, clearCart);
router.post("/merge-guest", protectedRoute, mergeGuestCartToUser);

export default router;
