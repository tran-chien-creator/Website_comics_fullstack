import express from "express";
import { getMyOrders } from "../../controllers/client-comic/order.controller.js";
import {
  createOrder,
  getOrders,
  updateOrderStatus,
  getOrderById,
  getMyOrderDetail,
} from "../../controllers/admin-comic/order.controller.js";
import { protectedRoute } from "../../middlewares/auth.middleware.js";
import { optionalAuth } from "../../middlewares/optionalAuth.middleware.js";

const router = express.Router();

// Phía trang chủ
router.get("/", protectedRoute, getMyOrders);
router.post("/", optionalAuth, createOrder);
//Phía chi tiết người dùng lấy theo nanoid
router.get("/my/:orderCode", protectedRoute, getMyOrderDetail);
router.get("/admin", getOrders);
router.get("/:id", getOrderById);
router.patch("/:id/status", updateOrderStatus);

export default router;
