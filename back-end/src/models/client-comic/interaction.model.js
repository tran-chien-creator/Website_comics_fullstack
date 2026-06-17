import mongoose from "mongoose";

const interactionSchema = new mongoose.Schema(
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
    interactionScore: {
      type: Number,
      required: true,
      default: 0,
    },
    sources: [{ type: String }],
  },
  { timestamps: true },
);

interactionSchema.index({ userId: 1, comicId: 1 }, { unique: true });

export default mongoose.model("Interactions", interactionSchema);
