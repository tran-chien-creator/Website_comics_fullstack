import express from "express";
import {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  patchUserStatus,
} from "../../controllers/admin-comic/user.controller.js";
import { uploadAvatar } from "../../middlewares/upload.middleware.js";

const router = express.Router();

router.get("/", getAllUsers);
router.post("/create", uploadAvatar.single("avatar"), createUser);
router.put("/update/:id", uploadAvatar.single("avatar"), updateUser);
router.patch("/:id/status", patchUserStatus);
router.delete("/:id", deleteUser);
router.get("/:id", getUserById);

export default router;
