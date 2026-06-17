import express from "express";
import {
  getAllCoupons,
  getCouponById,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  getActiveCoupons,
  validateCoupon,
  applyCoupon,
} from "../../controllers/admin-comic/coupon.controller.js";

const router = express.Router();

// Admin routes
router.get("/", getAllCoupons);
router.get("/:id", getCouponById);
router.post("/create", createCoupon);
router.put("/update/:id", updateCoupon);
router.delete("/:id", deleteCoupon);

// Client routes (có thể tách riêng sau)
router.get("/active/list", getActiveCoupons);
router.post("/validate", validateCoupon);
router.post("/apply", applyCoupon);

export default router;
