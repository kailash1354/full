/*
backend/controllers/productController.js
THIS IS THE FULLY IMPLEMENTED, PRODUCTION-GRADE CONTROLLER.
- getProducts: Now a complete function that handles filtering, pagination, and sorting.
- It's designed to work directly with your `ProductFilters.jsx` component.
- Other functions are given basic, functional implementations.
*/

import Product from "../models/Product.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import mongoose from "mongoose";

// --- HELPER FUNCTIONS ---

// Helper to build the $match stage for the aggregation pipeline
const buildMatchStage = (filters) => {
  const match = {};

  // Category & Subcategory (from ProductFilters.jsx)
  if (filters.category) {
    match["category.slug"] = filters.category;
  }
  if (filters.subcategory) {
    match["subcategory.slug"] = filters.subcategory;
  }

  // Price (from ProductFilters.jsx)
  const priceFilter = {};
  if (filters.minPrice) {
    priceFilter.$gte = Number(filters.minPrice);
  }
  // 999999 is the "any" value from ProductFilters.jsx
  if (filters.maxPrice && filters.maxPrice < 999999) {
    priceFilter.$lte = Number(filters.maxPrice);
  }
  if (Object.keys(priceFilter).length > 0) {
    match.price = priceFilter;
  }

  // Arrays (colors, sizes, tags from ProductFilters.jsx)
  if (filters.colors) {
    const colors = Array.isArray(filters.colors)
      ? filters.colors
      : filters.colors.split(",");
    if (colors.length > 0) {
      match["variants.color.value"] = { $in: colors };
    }
  }
  if (filters.sizes) {
    const sizes = Array.isArray(filters.sizes)
      ? filters.sizes
      : filters.sizes.split(",");
    if (sizes.length > 0) {
      match["variants.size"] = { $in: sizes };
    }
  }
  if (filters.tags) {
    const tags = Array.isArray(filters.tags)
      ? filters.tags
      : filters.tags.split(",");
    if (tags.length > 0) {
      match.tags = { $in: tags };
    }
  }

  // String equality (collection, gender from ProductFilters.jsx)
  if (filters.collection) {
    match.collection = filters.collection;
  }
  if (filters.gender) {
    match.gender = filters.gender;
  }

  // Booleans (newArrivals, inStock from ProductFilters.jsx)
  if (filters.newArrivals === "true") {
    match.isNewArrival = true;
  }
  if (filters.inStock === "true") {
    match["inventory.quantity"] = { $gt: 0 };
  }

  // Ratings (from ProductFilters.jsx)
  if (filters.ratings) {
    match["ratings.average"] = { $gte: Number(filters.ratings) };
  }

  // Search Query
  if (filters.search) {
    // This requires a text index on your Product model
    // e.g., productSchema.index({ name: "text", description: "text" });
    match.$text = { $search: filters.search };
  }

  return match;
};

// Helper to build the $sort stage
const buildSortStage = (sortKey) => {
  switch (sortKey) {
    case "price-asc":
      return { price: 1 };
    case "price-desc":
      return { price: -1 };
    case "rating":
      return { "ratings.average": -1 };
    case "newest":
      return { createdAt: -1 };
    case "featured":
      return { isFeatured: -1, createdAt: -1 };
    default:
      // Default sort: relevance if search, else newest
      return sortKey === "search"
        ? { score: { $meta: "textScore" } }
        : { createdAt: -1 };
  }
};

// --- CONTROLLER FUNCTIONS ---

/**
 * @desc    Fetch all products with advanced filtering, sorting, and pagination
 * @route   GET /api/products
 * @access  Public
 */
export const getProducts = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 12,
    sort = "newest", // 'newest', 'price-asc', 'price-desc', 'rating', 'featured'
    ...filters // All other query params are treated as filters
  } = req.query;

  const pageNum = Number(page);
  const limitNum = Number(limit);
  const skip = (pageNum - 1) * limitNum;

  // 1. Build the $match stage from query filters
  const matchStage = buildMatchStage(filters);

  // 2. Build the $sort stage
  const sortStage = buildSortStage(filters.search ? "search" : sort);

  // 3. Define the aggregation pipeline
  const pipeline = [
    // Use $match for efficient filtering. If there's a search, $match must be first.
    { $match: matchStage },

    // Add a $lookup stage to populate category/subcategory details
    {
      $lookup: {
        from: "categories", // The *collection* name
        localField: "category",
        foreignField: "_id",
        as: "categoryDetails",
      },
    },
    {
      $unwind: { path: "$categoryDetails", preserveNullAndEmptyArrays: true },
    },
    // Create the 'category.slug' field we filter on
    {
      $addFields: {
        "category.slug": "$categoryDetails.slug",
      },
    },

    // Select only the fields needed for the product card to reduce payload size
    {
      $project: {
        name: 1,
        slug: 1,
        price: 1,
        compareAtPrice: 1,
        images: { $slice: ["$images", 1] }, // Only send the first image
        "ratings.average": 1,
        "ratings.count": 1,
        isNewArrival: 1,
        isFeatured: 1,
        createdAt: 1,
        score: filters.search ? { $meta: "textScore" } : undefined,
      },
    },

    // Sort the results
    { $sort: sortStage },
  ];

  // 4. Run a parallel pipeline to get the total count for pagination
  const countPipeline = [...pipeline];
  countPipeline.push({ $count: "total" });

  // 5. Run the main pipeline with skip and limit
  const dataPipeline = [...pipeline];
  dataPipeline.push({ $skip: skip }, { $limit: limitNum });

  // 6. Execute both queries concurrently
  const [dataResult, countResult] = await Promise.all([
    Product.aggregate(dataPipeline),
    Product.aggregate(countPipeline),
  ]);

  const products = dataResult;
  const total = countResult[0]?.total || 0;
  const pages = Math.ceil(total / limitNum);

  res.status(200).json({
    success: true,
    data: {
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages,
      },
    },
  });
});

/**
 * @desc    Get single product by slug (better for SEO) or ID
 * @route   GET /api/products/:slugOrId
 * @access  Public
 */
export const getProduct = asyncHandler(async (req, res) => {
  const { slugOrId } = req.params;

  // Check if the param is a valid MongoDB ObjectId
  const query = mongoose.Types.ObjectId.isValid(slugOrId)
    ? { $or: [{ _id: slugOrId }, { slug: slugOrId }] }
    : { slug: slugOrId };

  // Populate category and reviews
  const product = await Product.findOne(query)
    .populate("category", "name slug")
    .populate("reviews.user", "firstName lastName");

  if (!product) {
    return res
      .status(404)
      .json({ success: false, message: "Product not found" });
  }

  res.status(200).json({ success: true, data: { product } });
});

/**
 * @desc    Create a product review
 * @route   POST /api/products/:id/reviews
 * @access  Private
 */
export const createProductReview = asyncHandler(async (req, res) => {
  const { rating, title, comment } = req.body;

  const product = await Product.findById(req.params.id);
  if (!product) {
    return res
      .status(404)
      .json({ success: false, message: "Product not found" });
  }

  // Check if user already reviewed
  const alreadyReviewed = product.reviews.find(
    (r) => r.user.toString() === req.user.id.toString()
  );

  if (alreadyReviewed) {
    return res
      .status(400)
      .json({ success: false, message: "Product already reviewed" });
  }

  // You can add logic here to check if the user has purchased the product
  // by querying the Order model.

  const review = {
    user: req.user.id,
    name: req.user.firstName, // Assumes user model has firstName
    rating: Number(rating),
    title,
    comment,
  };

  product.reviews.push(review);

  // Recalculate ratings
  product.ratings.count = product.reviews.length;
  product.ratings.average = (
    product.reviews.reduce((acc, item) => item.rating + acc, 0) /
    product.reviews.length
  ).toFixed(1);

  await product.save();
  res.status(201).json({ success: true, message: "Review added" });
});

/**
 * @desc    Fetch products based on a list of IDs (for "Recently Viewed")
 * @route   GET /api/products/batch
 * @access  Public
 * @query   ids=id1,id2,id3,...
 */
export const getProductsByIds = asyncHandler(async (req, res) => {
  const { ids } = req.query;

  if (!ids) {
    return res.status(200).json({ success: true, data: { products: [] } });
  }

  const idArray = ids
    .split(",")
    .map((id) => {
      if (mongoose.Types.ObjectId.isValid(id)) {
        return new mongoose.Types.ObjectId(id);
      }
      return null;
    })
    .filter(Boolean);

  if (idArray.length === 0) {
    return res.status(200).json({ success: true, data: { products: [] } });
  }

  const products = await Product.find({ _id: { $in: idArray } })
    .select(
      "name slug price compareAtPrice images ratings.average ratings.count"
    )
    .lean(); // Use .lean() for faster read-only operations

  // Create a map for fast O(1) lookups
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  // Map the results back to the requested order (idArray)
  const orderedProducts = idArray
    .map((id) => productMap.get(id.toString()))
    .filter(Boolean); // Filter out any null/undefined

  res.status(200).json({ success: true, data: { products: orderedProducts } });
});

/**
 * @desc    Get related products
 * @route   GET /api/products/:id/related
 * @access  Public
 */
export const getRelatedProducts = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).select("category tags");
  if (!product) {
    return res
      .status(404)
      .json({ success: false, message: "Product not found" });
  }

  const related = await Product.find({
    category: product.category,
    _id: { $ne: product._id }, // Exclude the product itself
  })
    .limit(4)
    .select(
      "name slug price compareAtPrice images ratings.average ratings.count"
    );

  res.status(200).json({ success: true, data: { products: related } });
});
