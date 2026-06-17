import fs from "fs";
import path from "path";
import User from "../../models/client-comic/user.model.js";

const toSafeUser = (user) => {
  const { password: _password, ...rest } = user.toObject
    ? user.toObject()
    : { ...user };
  return rest;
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

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();
    res.json(users);
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }
    res.json(user);
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

export const createUser = async (req, res) => {
  try {
    const { email, password, fullName, name, username, phone, address, role } =
      req.body;
    const displayName = fullName || name;
    if (!email || !password || !displayName) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập đầy đủ email, mật khẩu và họ tên" });
    }
    const existing = await User.findOne({ email: String(email).toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: "Email đã tồn tại" });
    }

    const phoneVal = phone != null ? String(phone).trim() : "";
    if (phoneVal && !/^[0-9]{9,11}$/.test(phoneVal)) {
      return res
        .status(400)
        .json({ message: "Số điện thoại không hợp lệ (9–11 số)" });
    }

    const payload = {
      email: String(email).trim().toLowerCase(),
      password: String(password),
      name: String(displayName).trim(),
      username: username != null ? String(username).trim() : "",
      address: address != null ? String(address).trim() : "",
      role: role === "admin" ? "admin" : "user",
      status: "active",
    };
    if (phoneVal) payload.phone = phoneVal;
    if (req.file) {
      payload.avatar = `/uploads/images-avatars/${req.file.filename}`;
    }

    const user = await User.create(payload);
    return res.status(201).json({
      message: "Tạo người dùng thành công",
      user: toSafeUser(user),
    });
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }

    const {
      email,
      password,
      fullName,
      name,
      username,
      phone,
      address,
      role,
      status,
    } = req.body;

    if (email !== undefined) {
      const nextEmail = String(email).trim().toLowerCase();
      const taken = await User.findOne({
        email: nextEmail,
        _id: { $ne: user._id },
      });
      if (taken) {
        return res.status(400).json({ message: "Email đã được sử dụng" });
      }
      user.email = nextEmail;
    }

    if (fullName !== undefined || name !== undefined) {
      const displayName = fullName !== undefined ? fullName : name;
      const t = String(displayName).trim();
      if (!t) {
        return res.status(400).json({ message: "Họ tên không được để trống" });
      }
      user.name = t;
    }

    if (username !== undefined) {
      user.username = String(username).trim();
    }

    if (phone !== undefined) {
      const p = String(phone).trim();
      if (p && !/^[0-9]{9,11}$/.test(p)) {
        return res
          .status(400)
          .json({ message: "Số điện thoại không hợp lệ (9–11 số)" });
      }
      user.phone = p || undefined;
    }

    if (address !== undefined) {
      user.address = String(address).trim();
    }

    if (role !== undefined) {
      user.role = role === "admin" ? "admin" : "user";
    }

    if (status !== undefined) {
      if (!["active", "inactive", "banned"].includes(status)) {
        return res.status(400).json({ message: "Trạng thái không hợp lệ" });
      }
      user.status = status;
    }

    if (password !== undefined && String(password).trim()) {
      user.password = String(password).trim();
    }

    if (req.file) {
      unlinkAvatarIfLocal(user.avatar);
      user.avatar = `/uploads/images-avatars/${req.file.filename}`;
    }

    await user.save();
    return res.status(200).json({
      message: "Cập nhật thành công",
      user: toSafeUser(user),
    });
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

export const patchUserStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !["active", "inactive", "banned"].includes(status)) {
      return res.status(400).json({ message: "Trạng thái không hợp lệ" });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status },
      { returnDocument: "after", runValidators: true },
    ).select("-password");
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }
    return res.status(200).json({ message: "Đã cập nhật trạng thái", user });
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }
    unlinkAvatarIfLocal(user.avatar);
    await User.findByIdAndDelete(req.params.id);
    return res.status(200).json({ message: "Đã xóa người dùng" });
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};
