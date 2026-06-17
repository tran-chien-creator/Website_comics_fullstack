import mongoose from "mongoose";

const favoriteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      required: true,
    },
    comicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comics",
      required: true,
    },
  },
  { timestamps: true },
);

// mỗi user chỉ like 1 lần / 1 truyện
favoriteSchema.index({ userId: 1, comicId: 1 }, { unique: true });

const Favorite = mongoose.model("Favorites", favoriteSchema);

export default Favorite;
