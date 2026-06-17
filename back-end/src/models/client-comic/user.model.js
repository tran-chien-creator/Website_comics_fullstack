import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { nanoid } from "nanoid";

const userSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      unique: true,
      required: true,
      default: () => `USER-${nanoid(8)}`,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    username: {
      type: String,
      trim: true,
      default: "",
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
    },

    phone: {
      type: String,
      trim: true,
      validate: {
        validator(v) {
          return v == null || v === "" || /^[0-9]{9,11}$/.test(v);
        },
        message: "Số điện thoại không hợp lệ (9–11 số)",
      },
    },

    province: {
      type: String,
      trim: true,
      default: "",
    },

    district: {
      type: String,
      trim: true,
      default: "",
    },

    ward: {
      type: String,
      trim: true,
      default: "",
    },

    address: {
      type: String,
      trim: true,
      default: "",
    },

    avatar: {
      type: String,
      default: "",
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    status: {
      type: String,
      enum: ["active", "inactive", "banned"],
      default: "active",
    },
    tier: {
      type: String,
      enum: ["bronze", "silver", "gold", "diamond"],
      default: "bronze",
    },

    totalSpent6Months: {
      type: Number,
      default: 0,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.pre("save", async function () {
  const User = mongoose.model("Users");

  // Tạo CODE
  // Hash password
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 10);
});

const User = mongoose.model("Users", userSchema);

export default User;
