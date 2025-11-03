// backend/controllers/cart.controller.js
import { asyncHandler } from "../middleware/errorHandler.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

// Helper function to get or create a cart
const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

// Helper function to check variant equality
const areVariantsEqual = (v1, v2) => {
  if (!v1 && !v2) return true;
  if (!v1 || !v2) return false;
  // --- FIX: Check for properties that actually exist on your variant ---
  // Assuming 'name' and 'value' based on your models
  return v1.name === v2.name && v1.value === v2.value;
  // --- END FIX ---
};

// @desc    Get user's cart
// @route   GET /api/cart
export const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user.id }).populate({
    path: "items.product",
    model: "Product",
    select: "name price images slug", // Added slug
  });

  if (!cart) {
    return res.status(200).json({
      success: true,
      // Send a valid empty cart structure
      cart: {
        _id: null,
        user: req.user.id,
        items: [],
        subtotal: 0,
        taxPrice: 0,
        shippingPrice: 0,
        discount: 0,
        total: 0,
      },
    });
  }

  // Use the cart's built-in total calculation
  await cart.calculateTotals(); // Ensure totals are fresh

  res.status(200).json({ success: true, cart: cart.toObject() });
});

// @desc    Add item to cart
// @route   POST /api/cart/items
export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity, variant } = req.body;
  const userId = req.user.id;

  const product = await Product.findById(productId);
  if (!product) {
    return res
      .status(404)
      .json({ success: false, message: "Product not found" });
  }
  // TODO: Add real stock checking logic here

  const cart = await getOrCreateCart(userId);

  // Use the 'addItem' method from your Cart model
  await cart.addItem(productId, quantity, variant);

  // Populate and return the full cart
  const populatedCart = await Cart.findById(cart._id).populate({
    path: "items.product",
    select: "name price images slug",
  });

  res
    .status(200)
    .json({ success: true, message: "Item added", cart: populatedCart });
});

// @desc    Update cart item quantity
// @route   PUT /api/cart/items/:itemId
export const updateCartItem = asyncHandler(async (req, res) => {
  // --- FIX: Use itemId from params ---
  const { itemId } = req.params;
  const { quantity } = req.body;
  const userId = req.user.id;

  const cart = await getOrCreateCart(userId);

  // Find the item directly by its _id
  const item = cart.items.find((i) => i._id.toString() === itemId);

  if (item) {
    if (quantity > 0) {
      item.quantity = quantity;
      item.lastModified = new Date();
    } else {
      // Remove item if quantity is 0 or less
      cart.items = cart.items.filter((i) => i._id.toString() !== itemId);
    }
  } else {
    return res
      .status(404)
      .json({ success: false, message: "Item not in cart" });
  }
  // --- END FIX ---

  await cart.save(); // This will trigger calculateTotals
  const populatedCart = await Cart.findById(cart._id).populate({
    path: "items.product",
    select: "name price images slug",
  });
  res
    .status(200)
    .json({ success: true, message: "Quantity updated", cart: populatedCart });
});

// @desc    Remove item from cart
// @route   DELETE /api/cart/items/:itemId
export const removeCartItem = asyncHandler(async (req, res) => {
  // --- FIX: Use itemId from params ---
  const { itemId } = req.params;
  const userId = req.user.id;

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    return res.status(404).json({ success: false, message: "Cart not found" });
  }

  const initialLength = cart.items.length;
  // Filter out the item by its _id
  cart.items = cart.items.filter((item) => item._id.toString() !== itemId);

  if (cart.items.length === initialLength) {
    return res
      .status(404)
      .json({ success: false, message: "Item not in cart" });
  }
  // --- END FIX ---

  await cart.save(); // This will trigger calculateTotals
  const populatedCart = await Cart.findById(cart._id).populate({
    path: "items.product",
    select: "name price images slug",
  });
  res
    .status(200)
    .json({ success: true, message: "Item removed", cart: populatedCart });
});

// @desc    Clear cart
// @route   DELETE /api/cart
export const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);
  await cart.clear(); // Use the model method
  res.status(200).json({ success: true, message: "Cart cleared", cart });
});

// --- Other Functions ---

export const applyCoupon = asyncHandler(async (req, res) => {
  // This is a stub, replace with real coupon logic
  const { couponCode } = req.body;
  if (couponCode.toUpperCase() === "SALE10") {
    const cart = await getOrCreateCart(req.user.id);
    await cart.applyCoupon(couponCode, 10, "percentage"); // Apply 10%
    const populatedCart = await Cart.findById(cart._id).populate(
      "items.product"
    );
    return res.status(200).json({
      success: true,
      message: "Coupon applied",
      cart: populatedCart,
    });
  }
  res.status(400).json({ success: false, message: "Invalid coupon code" });
});

export const removeCoupon = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);
  await cart.removeCoupon();
  const populatedCart = await Cart.findById(cart._id).populate("items.product");
  res
    .status(200)
    .json({ success: true, message: "Coupon removed", cart: populatedCart });
});

export const updateShippingMethod = asyncHandler(async (req, res) => {
  const { method } = req.body;
  const cart = await getOrCreateCart(req.user.id);
  cart.shippingMethod = method;
  await cart.save();
  const populatedCart = await Cart.findById(cart._id).populate("items.product");
  res.status(200).json({ success: true, cart: populatedCart });
});

export const validateStock = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);
  const stockValidation = await cart.validateStock();
  res.status(200).json({
    success: true,
    isValid: stockValidation.isValid,
    issues: stockValidation.issues,
  });
});

export const mergeCart = asyncHandler(async (req, res) => {
  // This is complex logic, stubbed for now
  console.log("mergeCart function not implemented");
  res.status(501).json({ success: false, message: "Not Implemented" });
});

export const getCartCount = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) {
    return res.status(200).json({ success: true, count: 0 });
  }
  const count = cart.items.reduce((acc, item) => acc + item.quantity, 0);
  res.status(200).json({ success: true, count });
});
