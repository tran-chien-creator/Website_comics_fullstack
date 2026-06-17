import mongoose from "mongoose";
import slugify from "slugify";
import { nanoid } from "nanoid";

const genreSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      unique: true,
      required: true,
      default: () => `GER-${nanoid(8)}`,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      unique: true,
      index: true,
    },

    description: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["show", "hide"],
      default: "show",
    },
  },
  {
    timestamps: true,
  },
);
genreSchema.pre("save", async function () {
  const Genre = mongoose.model("Genres");

  // Tạo SLUG
  if (this.isModified("name") || !this.slug) {
    let baseSlug = slugify(this.name, {
      lower: true,
      strict: true,
    });

    if (!baseSlug) baseSlug = `gerne-${Date.now()}`;

    let slug = baseSlug;
    let count = 1;

    while (await Genre.exists({ slug, _id: { $ne: this._id } })) {
      slug = `${baseSlug}-${count}`;
      count++;
    }

    this.slug = slug;
  }
});

export default mongoose.model("Genres", genreSchema);
