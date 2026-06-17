import express from "express";
import {
  createContact,
  getContacts,
  getContactById,
  updateStatus,
  deleteContact,
} from "../../controllers/admin-comic/contact.controller.js";
import { optionalAuth } from "../../middlewares/optionalAuth.middleware.js";

const router = express.Router();

// user gửi
router.post("/", optionalAuth, createContact);

// admin
router.get("/", getContacts);
router.get("/:id", getContactById);
router.patch("/:id/status", updateStatus);
router.delete("/:id", deleteContact);

export default router;
