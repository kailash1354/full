// frontend/src/api/cart.js
import API from "./config";

// Get cart
export const getCart = async () => {
  const response = await API.get("/cart");
  return response.data;
};

// Add item to cart
// ===================================
// ===           FIX START         ===
// ===================================
//
// Changed "/cart/item" to "/cart" to match your backend route
//
export const addItemToCart = async (productId, quantity, variant = null) => {
  // Data structure from your backend cart.controller.js
  const itemData = { productId, quantity, variant };
  const response = await API.post("/cart", itemData);
  return response.data;
};
// ===================================
// ===           FIX END           ===
// ===================================

// Update cart item quantity
// ===================================
// ===           FIX START         ===
// ===================================
//
// Changed "/cart/item/:itemId" to "/cart/items/:itemId" to match your backend route
//
export const updateItemQuantity = async (itemId, quantity) => {
  // Your backend route uses the *item's* _id, not the product's
  const response = await API.put(`/cart/items/${itemId}`, { quantity });
  return response.data;
};
// ===================================
// ===           FIX END           ===
// ===================================

// Remove item from cart
// ===================================
// ===           FIX START         ===
// ===================================
//
// Changed "/cart/item/:itemId" to "/cart/items/:itemId" to match your backend route
//
export const removeItemFromCart = async (itemId) => {
  // Your backend route uses the *item's* _id
  const response = await API.delete(`/cart/items/${itemId}`);
  return response.data;
};
// ===================================
// ===           FIX END           ===
// ===================================

// Clear cart
export const clearCart = async () => {
  const response = await API.delete("/cart");
  return response.data;
};

// Apply coupon
export const applyCoupon = async (couponCode) => {
  // Your backend expects { couponCode: "..." }
  const response = await API.post("/cart/coupon", { couponCode });
  return response.data;
};

// Remove coupon
export const removeCoupon = async () => {
  const response = await API.delete("/cart/coupon");
  return response.data;
};

// Update shipping method
export const updateShippingMethod = async (method) => {
  const response = await API.put("/cart/shipping", { method });
  return response.data;
};

// Validate cart stock
export const validateStock = async () => {
  const response = await API.get("/cart/validate");
  return response.data;
};

// Merge guest cart
export const mergeGuestCart = async (guestCart) => {
  const response = await API.post("/cart/merge", { guestCart });
  return response.data;
};

// Get cart item count
export const getCartCount = async () => {
  const response = await API.get("/cart/count");
  return response.data;
};

// NOTE: We no longer use a default export
// export default cartAPI; // <-- REMOVED
