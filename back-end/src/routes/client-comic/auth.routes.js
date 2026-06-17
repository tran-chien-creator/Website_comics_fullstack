import express from "express";
import {
  register,
  login,
  logout,
  refreshAccessToken,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  verifyOTP,
  resetPassword,
} from "../../controllers/client-comic/auth.controller.js";
import { protectedRoute } from "../../middlewares/auth.middleware.js";
import { uploadAvatar } from "../../middlewares/upload.middleware.js";
const router = express.Router();
router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.post("/refresh", refreshAccessToken);
router.get("/me", protectedRoute, getMe);
router.patch(
  "/profile",
  protectedRoute,
  uploadAvatar.single("avatar"),
  updateProfile,
);
router.post("/change-password", protectedRoute, changePassword);
router.post("/forgot-password", forgotPassword);
router.post("/verify-otp", verifyOTP);
router.post("/reset-password", resetPassword);
export default router;
