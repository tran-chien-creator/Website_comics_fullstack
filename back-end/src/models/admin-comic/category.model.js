import mongoose from "mongoose";
import slugify from "slugify";
import { nanoid } from "nanoid";

const categorySchema = new mongoose.Schema(
  {
    code: {
      type: String,
      unique: true,
      required: true,
      default: () => `CAT-${nanoid(8)}`,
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

categorySchema.pre("save", async function () {
  const Category = mongoose.model("Categories");

  // Tạo SLUG
  if (this.isModified("name") || !this.slug) {
    let baseSlug = slugify(this.name, {
      lower: true,
      strict: true,
    });

    if (!baseSlug) baseSlug = `category-${Date.now()}`;

    let slug = baseSlug;
    let count = 1;

    while (await Category.exists({ slug, _id: { $ne: this._id } })) {
      slug = `${baseSlug}-${count}`;
      count++;
    }

    this.slug = slug;
  }
});

export default mongoose.model("Categories", categorySchema);
