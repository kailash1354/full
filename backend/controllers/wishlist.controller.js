// backend/controllers/wishlist.controller.js

import Wishlist from "../models/Wishlist.js";
import Product from "../models/Product.js";
import Cart from "../models/Cart.js"; // <-- Added import for Cart
import asyncHandler from "express-async-handler";

// @desc    Get user's wishlist
// @route   GET /api/wishlist
// @access  Private
export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id }).populate(
    "items.product"
  );

  if (wishlist) {
    res.json({
      success: true,
      wishlist,
    });
  } else {
    // If no wishlist, return a new, empty one
    res.json({
      success: true,
      wishlist: { user: req.user._id, items: [] },
    });
  }
});

// @desc    Add item to wishlist
// @route   POST /api/wishlist
// @access  Private
export const addToWishlist = asyncHandler(async (req, res) => {
  // This is the correct logic you already have
  const { productId, notes, priority } = req.body;

  if (!productId) {
    res.status(400);
    throw new Error("Product ID is required");
  }

  let wishlist = await Wishlist.findOne({ user: req.user._id });

  if (!wishlist) {
    // Create new wishlist if it doesn't exist
    wishlist = new Wishlist({
      user: req.user._id,
      items: [{ product: productId, notes, priority }],
    });
  } else {
    // Check if item already exists
    const existingItem = wishlist.items.find(
      (item) => item.product.toString() === productId
    );

    if (existingItem) {
      // Update existing item
      existingItem.notes = notes || existingItem.notes;
      existingItem.priority = priority || existingItem.priority;
    } else {
      // Add new item
      wishlist.items.push({ product: productId, notes, priority });
    }
  }

  await wishlist.save();
  await wishlist.populate("items.product");

  res.status(201).json({
    success: true,
    message: "Item added to wishlist",
    wishlist,
  });
});

// @desc    Remove item from wishlist
// @route   DELETE /api/wishlist/items/:productId
// @access  Private
export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const wishlist = await Wishlist.findOne({ user: req.user._id });

  if (wishlist) {
    wishlist.items = wishlist.items.filter(
      (item) => item.product.toString() !== productId
    );
    await wishlist.save();
    await wishlist.populate("items.product");
    res.json({
      success: true,
      message: "Item removed from wishlist",
      wishlist,
    });
  } else {
    res.status(404);
    throw new Error("Wishlist not found");
  }
});

// @desc    Clear wishlist
// @route   DELETE /api/wishlist
// @access  Private
export const clearWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id });

  if (wishlist) {
    wishlist.items = [];
    await wishlist.save();
    res.json({
      success: true,
      message: "Wishlist cleared",
      wishlist,
    });
  } else {
    res.status(404);
    throw new Error("Wishlist not found");
  }
});

// @desc    Update wishlist item
// @route   PUT /api/wishlist/items/:productId
// @access  Private
export const updateWishlistItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { notes, priority } = req.body;

  const wishlist = await Wishlist.findOne({ user: req.user._id });

  if (!wishlist) {
    res.status(404);
    throw new Error("Wishlist not found");
  }

  const item = wishlist.items.find(
    (item) => item.product.toString() === productId
  );

  if (!item) {
    res.status(404);
    throw new Error("Item not found in wishlist");
  }

  if (notes !== undefined) item.notes = notes;
  if (priority !== undefined) item.priority = priority;

  await wishlist.save();
  await wishlist.populate("items.product");

  res.json({
    success: true,
    message: "Wishlist item updated",
    wishlist,
  });
});

// @desc    Check if item is in wishlist
// @route   GET /api/wishlist/check/:productId
// @access  Private
export const checkInWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const wishlist = await Wishlist.findOne({ user: req.user._id });

  if (!wishlist) {
    return res.json({ isInWishlist: false });
  }

  const isInWishlist = wishlist.items.some(
    (item) => item.product.toString() === productId
  );

  res.json({ isInWishlist });
});

// @desc    Move item from wishlist to cart
// @route   POST /api/wishlist/move-to-cart/:productId
// @access  Private
export const moveToCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { quantity, variant } = req.body;

  // 1. Find Wishlist
  const wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    res.status(404);
    throw new Error("Wishlist not found");
  }

  // 2. Find item in wishlist
  const itemIndex = wishlist.items.findIndex(
    (item) => item.product.toString() === productId
  );
  if (itemIndex === -1) {
    res.status(404);
    throw new Error("Item not in wishlist");
  }

  // 3. Find Cart
  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  // 4. Check if product exists
  const product = await Product.findById(productId);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  // 5. Check if item already in cart
  const cartItemIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );

  if (cartItemIndex > -1) {
    // Update quantity
    cart.items[cartItemIndex].quantity += quantity || 1;
  } else {
    // Add to cart
    cart.items.push({
      product: productId,
      quantity: quantity || 1,
      price: product.price,
      variant: variant || null, // Ensure variant is passed
    });
  }

  // 6. Remove from wishlist
  wishlist.items.splice(itemIndex, 1);

  // 7. Save both
  await cart.save();
  await wishlist.save();
  await wishlist.populate("items.product"); // Repopulate updated wishlist

  // 8. Recalculate cart totals
  await cart.calculateTotals();
  await cart.populate("items.product");

  res.json({
    success: true,
    message: "Item moved to cart",
    cart,
    wishlist,
  });
});

// @desc    Generate a shareable link
// @route   POST /api/wishlist/share
// @access  Private
export const generateShareToken = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    // Create one if it doesn't exist
    const newWishlist = new Wishlist({ user: req.user._id });
    newWishlist.isPublic = true;
    newWishlist.generateShareToken();
    await newWishlist.save();

    return res.json({
      success: true,
      isPublic: newWishlist.isPublic,
      shareToken: newWishlist.shareToken,
    });
  }

  wishlist.isPublic = true;
  if (!wishlist.shareToken) {
    wishlist.generateShareToken();
  }

  await wishlist.save();
  res.json({
    success: true,
    isPublic: wishlist.isPublic,
    shareToken: wishlist.shareToken,
  });
});

// @desc    Revoke a shareable link
// @route   DELETE /api/wishlist/share
// @access  Private
export const revokeShareToken = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    res.status(404);
    throw new Error("Wishlist not found");
  }

  wishlist.isPublic = false;
  wishlist.shareToken = null;

  await wishlist.save();
  res.json({ success: true, message: "Sharing disabled" });
});

// @desc    Get a shared wishlist
// @route   GET /api/wishlist/shared/:token
// @access  Public
export const getSharedWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({
    shareToken: req.params.token,
    isPublic: true,
  })
    .populate("user", "name")
    .populate("items.product");

  if (!wishlist) {
    res.status(404);
    throw new Error("Shared wishlist not found or is private");
  }

  res.json({
    success: true,
    wishlist,
  });
});

// @desc    Update wishlist settings
// @route   PUT /api/wishlist/settings
// @access  Private
export const updateSettings = asyncHandler(async (req, res) => {
  const { name, description, isPublic } = req.body;
  const wishlist = await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    {
      name: name,
      description: description,
      isPublic: isPublic,
    },
    { new: true, runValidators: true, upsert: true }
  ).populate("items.product");

  res.json({
    success: true,
    message: "Wishlist settings updated",
    wishlist,
  });
});

// @desc    Get items by priority
// @route   GET /api/wishlist/priority/:priority
// @access  Private
export const getItemsByPriority = asyncHandler(async (req, res) => {
  const { priority } = req.params;
  const validPriorities = ["high", "medium", "low"];

  if (!validPriorities.includes(priority)) {
    res.status(400);
    throw new Error("Invalid priority level");
  }

  const wishlist = await Wishlist.findOne({ user: req.user._id }).populate(
    "items.product"
  );

  if (!wishlist) {
    res.status(404);
    throw new Error("Wishlist not found");
  }

  // Filter items manually
  const items = wishlist.items.filter((item) => item.priority === priority);

  res.json({
    success: true,
    items,
  });
});
