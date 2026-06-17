import express from "express";
import {
  getStockStats,
  getDashboardStats,
} from "../../controllers/admin-comic/stat.controller.js";
import {
  getRevenueStats,
  exportRevenueExcel,
} from "../../controllers/admin-comic/revenue.controller.js";

const router = express.Router();

router.get("/stocks", getStockStats);
router.get("/dashboard", getDashboardStats);

// Revenue endpoints
router.get("/revenue", getRevenueStats);
router.get("/revenue/export", exportRevenueExcel);

export default router;
