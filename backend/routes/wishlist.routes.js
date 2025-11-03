// backend/routes/wishlist.routes.js

import express from "express";
import { body } from "express-validator";
import { protect } from "../middleware/auth.js";
import { validationErrorHandler } from "../middleware/errorHandler.js";
// ===================================
// ===           FIX START         ===
// ===================================
//
// All function names have been corrected to match
// the exports from your controller file.
//
import {
  getWishlist,
  addToWishlist, // <-- Renamed from addItemToWishlist
  removeFromWishlist, // <-- Renamed from removeItemFromWishlist
  clearWishlist,
  updateWishlistItem,
  checkInWishlist, // <-- Renamed from checkWishlistItem
  moveToCart, // <-- Renamed from moveWishlistItemToCart
  getSharedWishlist,
  generateShareToken,
  revokeShareToken,
  updateSettings, // <-- Renamed from updateWishlistSettings
  getItemsByPriority,
} from "../controllers/wishlist.controller.js";
//
// ===================================
// ===           FIX END           ===
// ===================================

const router = express.Router();

// --- Validation Groups ---

const addItemValidation = [
  body("productId")
    .isMongoId()
    .withMessage("Please provide a valid product ID"),
  body("notes")
    .optional()
    .isLength({ max: 500 })
    .withMessage("Notes cannot exceed 500 characters"),
  body("priority")
    .optional()
    .isIn(["low", "medium", "high"])
    .withMessage("Priority must be low, medium, or high"),
  validationErrorHandler,
];

const updateItemValidation = [
  body("notes")
    .optional()
    .isLength({ max: 500 })
    .withMessage("Notes cannot exceed 500 characters"),
  body("priority")
    .optional()
    .isIn(["low", "medium", "high"])
    .withMessage("Priority must be low, medium, or high"),
  validationErrorHandler,
];

const moveToCartValidation = [
  body("quantity")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Quantity must be at least 1"),
  validationErrorHandler,
];

const settingsValidation = [
  body("name")
    .optional()
    .isLength({ min: 1, max: 100 })
    .withMessage("Wishlist name must be between 1 and 100 characters"),
  body("description")
    .optional()
    .isLength({ max: 500 })
    .withMessage("Description cannot exceed 500 characters"),
  validationErrorHandler,
];

// --- Public Routes ---

// Get a shared wishlist
router.get("/shared/:token", getSharedWishlist);

// --- Protected Routes ---

// All routes below this require a user to be logged in
router.use(protect);

router
  .route("/")
  .get(getWishlist)
  // ===================================
  // ===           FIX START         ===
  // ===================================
  .post(addItemValidation, addToWishlist) // <-- Use corrected function name
  // ===================================
  // ===           FIX END           ===
  // ===================================
  .delete(clearWishlist);

router
  .route("/items/:productId")
  // ===================================
  // ===           FIX START         ===
  // ===================================
  .delete(removeFromWishlist) // <-- Use corrected function name
  // ===================================
  // ===           FIX END           ===
  // ===================================
  .put(updateItemValidation, updateWishlistItem);

// ===================================
// ===           FIX START         ===
// ===================================
router.route("/check/:productId").get(checkInWishlist); // <-- Use corrected function name

router.route("/move-to-cart/:productId").post(moveToCartValidation, moveToCart); // <-- Use corrected function name

router.route("/share").post(generateShareToken).delete(revokeShareToken);

router.route("/settings").put(settingsValidation, updateSettings); // <-- Use corrected function name
// ===================================
// ===           FIX END           ===
// ===================================

router.route("/priority/:priority").get(getItemsByPriority);

export default router;
