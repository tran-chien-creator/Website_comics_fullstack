import express from "express";
import {
  getAllSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from "../../controllers/admin-comic/supplier.controller.js";

const router = express.Router();

router.get("/", getAllSuppliers);
router.post("/create", createSupplier);
router.put("/update/:id", updateSupplier);
router.delete("/delete/:id", deleteSupplier);
router.get("/:id", getSupplierById);

export default router;
