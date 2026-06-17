import express from "express";
import {
  getRevenueStats,
  exportRevenueExcel,
} from "../../controllers/admin-comic/revenue.controller.js";

const router = express.Router();

router.get("/", getRevenueStats);
router.get("/export", exportRevenueExcel);

export default router;
