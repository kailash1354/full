// backend/models/Lookbook.js
import mongoose from "mongoose";

const lookbookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Lookbook title is required"],
      trim: true,
      maxlength: [150, "Title cannot exceed 150 characters"],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      index: true,
    },
    description: {
      type: String,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    coverImage: {
      public_id: String,
      url: String,
      alt: String,
    },
    // This is the key part: an array of product IDs
    featuredProducts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
      },
    ],
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save middleware to generate slug from title
lookbookSchema.pre("save", function (next) {
  if (this.isModified("title")) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }
  next();
});

export default mongoose.model("Lookbook", lookbookSchema);
