import mongoose from "mongoose";
import { nanoid } from "nanoid";

const supplierSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      unique: true,
      required: true,
      default: () => `SUP-${nanoid(8)}`,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    phone: {
      type: String,
      trim: true,
      default: "",
    },

    address: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["active", "pause", "stop"],
      default: "active",
    },

    note: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model("Suppliers", supplierSchema);
