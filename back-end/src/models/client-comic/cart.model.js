// models/cart.model.js
import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema(
  {
    comicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comics",
      required: true,
    },
    quantity: {
      type: Number,
      default: 1,
      min: 1,
    },
    price: {
      type: Number,
      required: true,
    },
    reservedUntil: {
      type: Date,
      index: true,
    },
    name: String,
    thumbnail: String,
  },
  { _id: false },
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
    },
    guestToken: {
      type: String,
      trim: true,
      minlength: 10,
    },
    type: {
      type: String,
      enum: ["user", "guest"],
      default: "guest",
      required: true,
    },

    items: [cartItemSchema],

    totalPrice: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

cartSchema.index(
  { user: 1 },
  {
    unique: true,
    partialFilterExpression: {
      user: { $type: "objectId" },
    },
  },
);
cartSchema.index(
  { guestToken: 1 },
  {
    unique: true,
    partialFilterExpression: { guestToken: { $exists: true, $type: "string" } },
  },
);

// tự động tính totalPrice trước khi save
cartSchema.pre("save", function () {
  this.totalPrice = this.items.reduce((total, item) => {
    return total + item.price * item.quantity;
  }, 0);
});

export default mongoose.model("Carts", cartSchema);
