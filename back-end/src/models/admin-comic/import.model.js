import mongoose from "mongoose";
import { nanoid } from "nanoid";

const STATUS = ["pending", "approved", "imported", "completed", "canceled"];
const IMPORT_TYPE = ["existing", "new"];

const importSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      trim: true,
      required: true,
      default: () => `IMP-${nanoid(8)}`,
    },
    comic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comics",
      index: true,
    },
    importType: {
      type: String,
      enum: IMPORT_TYPE,
      default: "existing",
      index: true,
    },
    draftComic: {
      name: { type: String, default: "" },
      thumbnail: { type: String, default: "" },
      category: { type: String, default: "" },
      supplier: { type: String, default: "" },
      publisher: { type: String, default: "" },
      genres: [{ type: String }],
      author: { type: String, default: "" },
      pages: { type: Number, default: 0 },
      age: { type: String, default: "" },
      language: { type: String, default: "" },
      size: { type: String, default: "" },
      weight: { type: String, default: "" },
      format: { type: String, default: "" },
      description: { type: String, default: "" },
    },
    quantity: { type: Number, required: true, min: 1 },
    importPrice: { type: Number, required: true, min: 0 },
    note: { type: String, default: "" },
    importDate: { type: Date },
    status: {
      type: String,
      enum: STATUS,
      default: "pending",
      index: true,
    },
    importedAt: { type: Date },
    completedAt: { type: Date },
    createdBy: { type: String, default: "" },
    statusHistory: [
      {
        status: { type: String, enum: STATUS },
        time: { type: Date, default: Date.now },
        actor: { type: String, default: "System" },
      },
    ],
    createdComicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comics",
      default: null,
    },
  },
  { timestamps: true },
);

// Chỉ unique khi code là string khác rỗng.
importSchema.index(
  { code: 1 },
  {
    unique: true,
    partialFilterExpression: { code: { $type: "string", $ne: "" } },
  },
);

export { STATUS as IMPORT_STATUS };
export { IMPORT_TYPE };
export default mongoose.model("Imports", importSchema);
