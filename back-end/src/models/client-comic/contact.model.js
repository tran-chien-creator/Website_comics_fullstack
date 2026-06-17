import mongoose from "mongoose";
import { nanoid } from "nanoid";

const contactSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      unique: true,
      required: true,
      default: () => `CT-${nanoid(8)}`,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      default: null,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["pending", "resolved"],
      default: "pending",
    },
    reply: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

const Contact = mongoose.model("Contacts", contactSchema);

export default Contact;
