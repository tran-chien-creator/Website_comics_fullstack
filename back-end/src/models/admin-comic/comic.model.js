import mongoose from "mongoose";
import slugify from "slugify";
import { nanoid } from "nanoid";

const comicSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      unique: true,
      required: true,
      default: () => `COM-${nanoid(8)}`,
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

    // Ảnh bìa
    thumbnail: {
      type: String,
      default: "",
    },

    // Danh mục
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Categories",
    },

    categories: {
      type: String,
      default: "",
    },

    // Thể loại (chọn nhiều)
    genres: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Genres",
      },
    ],

    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Suppliers",
    },

    image: {
      type: String,
      default: "",
    },

    publisher: {
      type: String,
      default: "",
    },

    author: {
      type: String,
      default: "",
    },

    price: {
      type: Number,
      required: true,
      default: 0,
    },

    stock: {
      type: Number,
      default: 0,
    },
    holding: {
      type: Number,
      default: 0,
      min: 0,
    },

    pages: {
      type: Number,
      default: 0,
    },

    age: {
      type: String,
      default: "",
    },

    language: {
      type: String,
      default: "Tiếng Việt",
    },

    size: {
      type: String, // ví dụ 12 x 18 cm
      default: "",
    },

    weight: {
      type: String,
      default: "",
    },

    format: {
      type: String,
      default: "", // bìa mềm / bìa cứng
    },

    status: {
      type: String,
      enum: ["selling", "hidden", "out_of_stock"],
      default: "selling",
    },

    description: {
      type: String,
      default: "",
    },
    rating: {
      type: Number,
      default: 0,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    views: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  },
);

comicSchema.pre("save", async function () {
  const Comic = mongoose.model("Comics");

  // Tạo CODE
  // Tạo SLUG
  if (this.isModified("name") || !this.slug) {
    let baseSlug = slugify(this.name, {
      lower: true,
      strict: true,
    });

    if (!baseSlug) baseSlug = `comic-${Date.now()}`;

    let slug = baseSlug;
    let count = 1;

    while (await Comic.exists({ slug, _id: { $ne: this._id } })) {
      slug = `${baseSlug}-${count}`;
      count++;
    }

    this.slug = slug;
  }
});

export default mongoose.model("Comics", comicSchema);
