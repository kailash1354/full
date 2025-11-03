// frontend/src/api/wishlist.js
import API from "./config";
import axios from "axios";

// This API object matches all the functions
// your WishlistContext.jsx is trying to call.

const wishlistAPI = {
  // Get user's wishlist
  getWishlist: (signal) => {
    // Pass the abort signal for cleanup
    return API.get("/wishlist", { signal });
  },

  // Add item to wishlist
  addToWishlist: (itemData) => {
    // itemData is { productId, notes, priority }
    return API.post("/wishlist", itemData);
  },

  // Remove item from wishlist
  removeFromWishlist: (productId) => {
    // === THIS IS THE FIX ===
    // Added /items/ to match the backend route: /api/wishlist/items/:productId
    return API.delete(`/wishlist/items/${productId}`);
  },

  // Clear wishlist
  clearWishlist: () => {
    return API.delete("/wishlist");
  },

  // Update wishlist item
  updateWishlistItem: (productId, itemData) => {
    // === THIS IS THE FIX ===
    // Added /items/ to match the backend route: /api/wishlist/items/:productId
    return API.put(`/wishlist/items/${productId}`, itemData);
  },

  // Check if item is in wishlist
  checkInWishlist: (productId) => {
    return API.get(`/wishlist/check/${productId}`);
  },

  // Move item to cart
  moveToCart: (productId, quantity, variant) => {
    return API.post("/wishlist/move-to-cart", { productId, quantity, variant });
  },

  // Generate share token
  generateShareToken: () => {
    return API.post("/wishlist/share");
  },

  // Revoke share token
  revokeShareToken: () => {
    return API.delete("/wishlist/share");
  },

  // Update wishlist settings
  updateSettings: (settings) => {
    return API.put("/wishlist/settings", settings);
  },

  // Get items by priority
  getItemsByPriority: (priority) => {
    return API.get(`/wishlist/priority/${priority}`);
  },

  // Get shared wishlist
  getSharedWishlist: (token) => {
    return API.get(`/wishlist/shared/${token}`);
  },

  // Helper to check for cancelled requests
  isCancel: (error) => {
    return axios.isCancel(error);
  },
};

export default wishlistAPI;
