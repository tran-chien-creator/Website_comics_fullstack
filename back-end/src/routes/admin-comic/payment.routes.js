import express from "express";
import {
  createPayment,
  vnpayReturn,
} from "../../controllers/admin-comic/payment.controller.js";

const router = express.Router();

router.post("/create", createPayment);
router.get("/vnpay-return", vnpayReturn);

export default router;
