import User from "../models/client-comic/user.model.js";
import { verifyAccessToken } from "../utils/jwt.util.js";

export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];
    if (!token) {
      return next();
    }

    try {
      const decodedUser = verifyAccessToken(token);

      const user = await User.findById(decodedUser.id).select("-password");

      if (user) {
        req.user = user;
      }
    } catch (err) {}

    next();
  } catch (error) {
    console.error("optionalAuth error:", error);
    next();
  }
};
