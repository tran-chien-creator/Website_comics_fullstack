import mongoose from "mongoose";
import { nanoid } from "nanoid";

const orderItemSchema = new mongoose.Schema(
  {
    comicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comics",
      required: true,
    },
    title: String,
    price: Number,
    quantity: Number,
    image: String,
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      default: null,
    },

    items: [orderItemSchema],

    shippingAddress: {
      name: String,
      phone: String,
      email: String,
      province: String,
      district: String,
      ward: String,
      address: String,
      note: String,
    },

    shippingMethod: {
      type: String,
      enum: ["standard", "express"],
      default: "standard",
    },

    paymentMethod: {
      type: String,
      enum: ["cod", "vnpay"],
      default: "cod",
    },

    subtotal: Number,
    shippingFee: Number,
    discount: Number,
    total: Number,

    // Mã đơn hàng tự động
    orderCode: {
      type: String,
      unique: true,
      required: true,
      default: () => `ORD-${nanoid(8)}`,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "approved",
        "packing",
        "shipping",
        "completed",
        "cancelled",
      ],
      default: "pending",
    },
  },
  { timestamps: true },
);

export default mongoose.model("Orders", orderSchema);
