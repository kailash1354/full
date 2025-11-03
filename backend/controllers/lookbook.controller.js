// backend/controllers/lookbook.controller.js
import Lookbook from "../models/Lookbook.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import Product from "../models/Product.js"; // We need this to validate products

// @desc    Get all published lookbooks
// @route   GET /api/lookbooks
// @access  Public
export const getLookbooks = asyncHandler(async (req, res) => {
  const lookbooks = await Lookbook.find({ status: "published" })
    .select("title slug coverImage description")
    .sort("-createdAt");

  res.status(200).json({
    success: true,
    data: { lookbooks },
  });
});

// @desc    Get single lookbook by slug
// @route   GET /api/lookbooks/slug/:slug
// @access  Public
export const getLookbookBySlug = asyncHandler(async (req, res) => {
  const lookbook = await Lookbook.findOne({
    slug: req.params.slug,
    status: "published",
  }).populate({
    path: "featuredProducts",
    select: "name slug price compareAtPrice images ratings inventory", // Select fields needed for ProductCard
  });

  if (!lookbook) {
    return res.status(404).json({
      success: false,
      message: "Lookbook not found",
    });
  }

  res.status(200).json({
    success: true,
    data: { lookbook },
  });
});

// --- ADMIN ROUTES ---
// (We add protect/authorize middleware in the routes file)

// @desc    Create a lookbook
// @route   POST /api/lookbooks
// @access  Private/Admin
export const createLookbook = asyncHandler(async (req, res) => {
  const { title, description, coverImage, featuredProducts, status } = req.body;

  // Basic validation
  if (!title || !featuredProducts || featuredProducts.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Title and at least one featured product are required",
    });
  }

  const lookbook = await Lookbook.create({
    title,
    description,
    coverImage, // Assumes this is an object { public_id, url } from admin upload
    featuredProducts,
    status,
  });

  res.status(201).json({
    success: true,
    message: "Lookbook created successfully",
    data: { lookbook },
  });
});

// @desc    Update a lookbook
// @route   PUT /api/lookbooks/:id
// @access  Private/Admin
export const updateLookbook = asyncHandler(async (req, res) => {
  const lookbook = await Lookbook.findById(req.params.id);

  if (!lookbook) {
    return res.status(404).json({
      success: false,
      message: "Lookbook not found",
    });
  }

  const updatedLookbook = await Lookbook.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: "Lookbook updated successfully",
    data: { lookbook: updatedLookbook },
  });
});

// @desc    Delete a lookbook
// @route   DELETE /api/lookbooks/:id
// @access  Private/Admin
export const deleteLookbook = asyncHandler(async (req, res) => {
  const lookbook = await Lookbook.findById(req.params.id);

  if (!lookbook) {
    return res.status(404).json({
      success: false,
      message: "Lookbook not found",
    });
  }

  // Note: You would also delete the coverImage from Cloudinary here
  // if (lookbook.coverImage && lookbook.coverImage.public_id) {
  //   await deleteImage(lookbook.coverImage.public_id);
  // }

  await lookbook.deleteOne();

  res.status(200).json({
    success: true,
    message: "Lookbook deleted successfully",
  });
});
