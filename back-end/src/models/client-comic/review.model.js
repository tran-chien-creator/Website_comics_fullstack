import mongoose from "mongoose";
import { nanoid } from "nanoid";

const reviewSchema = new mongoose.Schema(
  {
    comic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comics",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    text: {
      type: String,
      trim: true,
    },
    // Mã bình luận tự động
    orderCode: {
      type: String,
      unique: true,
      required: true,
      default: () => `CMT-${nanoid(8)}`,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "hidden"],
      default: "pending",
    },
  },
  { timestamps: true },
);

export default mongoose.model("Reviews", reviewSchema);
