import User from "../models/client-comic/user.model.js";
import { verifyAccessToken } from "../utils/jwt.util.js";

export const protectedRoute = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "Không tìm thấy access token" });
    }

    let decodedUser;
    try {
      decodedUser = verifyAccessToken(token);
    } catch (_error) {
      // 401 để client (Axios interceptor) có thể gọi refresh token;
      // 403 thường dùng cho “đã đăng nhập nhưng không được phép”, không nên dùng cho JWT hết hạn/sai.
      return res
        .status(401)
        .json({ message: "Access token hết hạn hoặc không đúng" });
    }

    const user = await User.findById(decodedUser.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "Nguời dùng không tồn tại" });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Lỗi khi xác minh JWT trong authMiddleware", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};
