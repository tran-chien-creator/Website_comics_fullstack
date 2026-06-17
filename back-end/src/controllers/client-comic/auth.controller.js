import fs from "fs";
import path from "path";
import bcrypt from "bcrypt";
import User from "../../models/client-comic/user.model.js";
import OTP from "../../models/client-comic/otp.model.js";
import { generateOTP } from "../../utils/opt.js";
import { sendMail } from "../../utils/sendMail.js";
import Session from "../../models/client-comic/session.model.js";
import {
  signAccessToken,
  generateRefreshToken,
  getRefreshTokenExpiryDate,
} from "../../utils/jwt.util.js";

const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};

const toSafeUser = (user) => {
  const { password: _password, ...userData } = user.toObject();
  return userData;
};

const unlinkAvatarIfLocal = (avatarUrl) => {
  if (!avatarUrl || !avatarUrl.startsWith("/uploads/images-avatars/")) return;
  try {
    const rel = avatarUrl.replace(/^\/uploads\//, "");
    const fp = path.join(process.cwd(), "src/public/uploads", rel);
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
  } catch (_err) {
    /* ignore */
  }
};
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập đầy đủ thông tin" });
    }
    // Kiểm tra email đã tồn tại
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email đã tồn tại" });
    }
    // Taọ mới tài khoản
    const user = await User.create({ name, email, password });
    return res
      .status(201)
      .json({ message: "Đăng ký thành công", user: toSafeUser(user) });
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Đăng nhập
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập đầy đủ thông tin" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(400)
        .json({ message: "Email hoặc mật khẩu không đúng" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);

    if (!isPasswordCorrect) {
      return res
        .status(400)
        .json({ message: "Email hoặc mật khẩu không đúng" });
    }

    if (user.status === "inactive") {
      return res.status(403).json({
        message:
          "Tài khoản của bạn đang tạm khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.",
      });
    }

    if (user.status === "banned") {
      return res.status(403).json({
        message:
          "Tài khoản của bạn đã bị cấm. Vui lòng liên hệ quản trị viên nếu bạn nghĩ đây là nhầm lẫn.",
      });
    }

    const accessToken = signAccessToken(user);

    const refreshToken = generateRefreshToken();
    const expiresAt = getRefreshTokenExpiryDate();

    await Session.create({
      userId: user._id,
      refreshToken,
      expiresAt,
      userAgent: req.get("user-agent") || "",
      ip: req.ip || "",
    });

    res.cookie("refreshToken", refreshToken, {
      ...refreshCookieOptions,
      maxAge: expiresAt.getTime() - Date.now(),
    });

    return res.status(200).json({
      message: "Đăng nhập thành công",
      accessToken,
      user: toSafeUser(user),
    });
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Đăng xuất
export const logout = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;

    if (token) {
      await Session.deleteOne({ refreshToken: token });

      res.clearCookie("refreshToken", refreshCookieOptions);
    }

    return res.status(200).json({ message: "Đăng xuất thành công" });
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

export const refreshAccessToken = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({ message: "Không tìm thấy refresh token" });
    }

    const session = await Session.findOne({ refreshToken }).populate("userId");
    if (!session || !session.userId) {
      return res
        .status(401)
        .json({ message: "Refresh token không hợp lệ hoặc đã hết hạn" });
    }

    if (new Date(session.expiresAt).getTime() < Date.now()) {
      await Session.deleteOne({ _id: session._id });
      return res
        .status(401)
        .json({ message: "Refresh token không hợp lệ hoặc đã hết hạn" });
    }

    const user = session.userId;
    const newAccessToken = signAccessToken(user);
    const newRefreshToken = generateRefreshToken();
    const newExpiresAt = getRefreshTokenExpiryDate();

    session.refreshToken = newRefreshToken;
    session.expiresAt = newExpiresAt;
    session.userAgent = req.get("user-agent") || session.userAgent;
    session.ip = req.ip || session.ip;
    await session.save();

    res.cookie("refreshToken", newRefreshToken, {
      ...refreshCookieOptions,
      maxAge: newExpiresAt.getTime() - Date.now(),
    });

    return res.status(200).json({
      message: "Làm mới access token thành công",
      accessToken: newAccessToken,
      user: toSafeUser(user),
    });
  } catch (error) {
    console.error("Message:", error.message);
    return res.status(500).json({ message: error.message });
  }
};

export const getMe = async (req, res) => {
  try {
    return res.status(200).json({ user: req.user });
  } catch (error) {
    console.error("Message:", error.message);
    return res.status(500).json({ message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, phone, province, district, ward, address } = req.body;
    const updates = {};

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (!trimmed) {
        return res.status(400).json({ message: "Họ tên không được để trống" });
      }
      updates.name = trimmed;
    }

    if (phone !== undefined) {
      // Cho phép client "xóa" số điện thoại bằng cách gửi rỗng ("")
      const p = phone == null ? "" : String(phone).trim();
      if (p && !/^[0-9]{9,11}$/.test(p)) {
        return res
          .status(400)
          .json({ message: "Số điện thoại không hợp lệ (9–11 số)" });
      }
      updates.phone = p; // có thể là "" để clear
    }

    if (province !== undefined) {
      updates.province = String(province).trim();
    }

    if (district !== undefined) {
      updates.district = String(district).trim();
    }

    if (ward !== undefined) {
      updates.ward = String(ward).trim();
    }

    if (address !== undefined) {
      updates.address = String(address).trim();
    }

    if (req.file) {
      updates.avatar = `/uploads/images-avatars/${req.file.filename}`;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "Không có dữ liệu cập nhật" });
    }

    const prev = await User.findById(req.user._id).select("avatar");

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      returnDocument: "after",
      runValidators: true,
    }).select("-password");

    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }

    if (
      req.file &&
      prev?.avatar &&
      prev.avatar.startsWith("/uploads/images-avatars/") &&
      prev.avatar !== user.avatar
    ) {
      unlinkAvatarIfLocal(prev.avatar);
    }

    return res.status(200).json({ message: "Cập nhật thành công", user });
  } catch (error) {
    console.error("Message:", error.message);
    return res.status(500).json({ message: error.message });
  }
};

// Thay đổi mật khẩu
export const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const userId = req.user?._id;

    // Validate input
    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        message: "Mật khẩu cũ và mật khẩu mới là bắt buộc.",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        message: "Mật khẩu mới phải có ít nhất 6 ký tự.",
      });
    }

    // Lấy user từ database
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        message: "Không tìm thấy người dùng.",
      });
    }

    // Kiểm tra mật khẩu cũ
    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Mật khẩu hiện tại không chính xác.",
      });
    }

    // Kiểm tra mật khẩu mới khác mật khẩu cũ
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      return res.status(400).json({
        message: "Mật khẩu mới phải khác mật khẩu hiện tại.",
      });
    }

    user.password = newPassword;
    await user.save();

    // Xóa tất cả sessions của user để buộc đăng nhập lại
    await Session.deleteMany({ userId });
    res.clearCookie("refreshToken", refreshCookieOptions);

    return res.status(200).json({
      message: "Đã thay đổi mật khẩu thành công. Vui lòng đăng nhập lại.",
    });
  } catch (error) {
    console.error("Change password error:", error.message);
    return res.status(500).json({
      message: "Lỗi server. Vui lòng thử lại.",
    });
  }
};

export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(404).json({ message: "Email không tồn tại" });
  }

  // xóa OTP cũ
  await OTP.deleteMany({ email });

  const otp = generateOTP();

  await OTP.create({
    email,
    otp,
    expireAt: Date.now() + 3 * 60 * 1000, // 3 phút
  });

  await sendMail({
    to: email,
    subject: "Mã OTP reset mật khẩu",
    html: `Mã OTP reset mật khẩu của bạn là: ${otp}. Hết hạn sau 3 phút`,
  });

  return res.status(200).json({ message: "Đã gửi OTP reset mật khẩu" });
};

export const verifyOTP = async (req, res) => {
  const { email, otp } = req.body;

  console.log("EMAIL:", `"${email}"`);
  console.log("OTP FE:", `"${otp}"`);

  const record = await OTP.findOne({ email, otp });

  console.log("RECORD:", record);

  if (!record) {
    return res.status(400).json({ message: "OTP không đúng" });
  }

  if (record.expireAt < Date.now()) {
    return res.status(400).json({ message: "OTP đã hết hạn" });
  }

  res.json({ message: "OTP hợp lệ" });
};

export const resetPassword = async (req, res) => {
  const { email, newPassword } = req.body;

  const hash = await bcrypt.hash(newPassword, 10);

  await User.updateOne({ email }, { password: hash });

  await OTP.deleteMany({ email });

  res.json({ message: "Đổi mật khẩu thành công" });
};
