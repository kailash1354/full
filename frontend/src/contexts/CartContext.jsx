// frontend/src/contexts/CartContext.jsx
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import {
  getCart,
  addItemToCart,
  updateItemQuantity,
  removeItemFromCart,
  clearCart as apiClearCart,
  applyCoupon as apiApplyCoupon,
  removeCoupon as apiRemoveCoupon,
} from "../api/cart.js";
import { useAuth } from "./AuthContext.jsx";
import toast from "react-hot-toast";

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false); // For item-specific loading
  const { isAuthenticated, user } = useAuth();

  // Load cart from local storage (for guests)
  const loadCartFromLocalStorage = () => {
    try {
      const localCart = localStorage.getItem("cart");
      if (localCart) {
        const parsedCart = JSON.parse(localCart);
        setCart(parsedCart);
        setCartCount(parsedCart.items.length);
      } else {
        // Create a basic empty cart structure for guests
        const guestCart = {
          items: [],
          subtotal: 0,
          total: 0,
          discount: 0,
          taxPrice: 0,
          shippingPrice: 0,
        };
        setCart(guestCart);
        setCartCount(0);
      }
    } catch (err) {
      console.error("Failed to load cart from local storage:", err);
      localStorage.removeItem("cart"); // Clear corrupted cart
    }
    setIsLoading(false);
  };

  // Load cart from API (for logged-in users)
  const loadCart = useCallback(async () => {
    if (!isAuthenticated) {
      loadCartFromLocalStorage();
      return;
    }

    setIsLoading(true);
    try {
      const response = await getCart();
      if (response && response.cart) {
        setCart(response.cart);
        setCartCount(response.cart.items.length);
      } else {
        // Handle unexpected response
        throw new Error("Invalid cart response from server");
      }
    } catch (err) {
      console.error("Failed to load cart:", err);
      toast.error(err.message || "Could not load your cart. Please try again.");
      // Fallback to a guest cart to prevent app crash
      loadCartFromLocalStorage();
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  // Sync local cart to DB when user logs in
  const syncCart = async () => {
    setIsLoading(true);
    const localCart = JSON.parse(localStorage.getItem("cart") || "{}");
    if (localCart && localCart.items && localCart.items.length > 0) {
      try {
        // We could merge here, but for simplicity, we'll overwrite
        // A better implementation would be an /api/cart/merge endpoint
        for (const item of localCart.items) {
          await addItemToCart(item.product, item.quantity, item.variant);
        }
        localStorage.removeItem("cart");
        toast.success("Your local cart has been synced!");
      } catch (err) {
        console.error("Failed to sync local cart:", err);
        toast.error("Could not sync your local cart.");
      }
    }
    // Always load the definitive cart from the server after sync attempt
    await loadCart();
    setIsLoading(false);
  };

  // Main effect: Load cart on auth change
  useEffect(() => {
    if (isAuthenticated) {
      syncCart();
    } else {
      loadCart();
    }
  }, [isAuthenticated, loadCart]);

  // --- CART ACTIONS ---

  const handleCartAction = async (action, successMessage) => {
    setIsUpdating(true); // Use item-specific loading
    let newCart = null;
    let error = null;

    try {
      if (isAuthenticated) {
        const response = await action();
        newCart = response.cart; // All API calls return { success: true, cart: {...} }
      } else {
        // Handle local storage for guests
        newCart = action(); // Local actions will just return the new cart
      }
    } catch (err) {
      console.error(err);
      error = err.response?.data?.message || err.message || "An error occurred";
    }

    if (newCart) {
      setCart(newCart);
      setCartCount(newCart.items.length);
      if (isAuthenticated) {
        toast.success(successMessage);
      } else {
        localStorage.setItem("cart", JSON.stringify(newCart));
      }
    } else {
      toast.error(error);
      // ===================================
      // ===           FIX START         ===
      // ===================================
      //
      // Re-throw the error so the component that called this
      // (e.g., ProductDetail) knows the action failed and can
      // stop its own logic (like setting `setJustAdded(true)`).
      //
      throw new Error(error);
      //
      // ===================================
      // ===           FIX END           ===
      // ===================================
    }

    setIsUpdating(false);
  };

  // Helper for guest cart: Add
  const addGuestItem = (product, quantity, variant) => {
    const currentCart = JSON.parse(
      localStorage.getItem("cart") || JSON.stringify(cart)
    );
    const itemIndex = currentCart.items.findIndex(
      (i) =>
        i.product._id === product._id && i.variant?.value === variant?.value
    );

    if (itemIndex > -1) {
      currentCart.items[itemIndex].quantity += quantity;
    } else {
      currentCart.items.push({
        _id: `${product._id}-${variant?.value || ""}`, // Mock item ID
        product: product,
        quantity: quantity,
        variant: variant,
      });
    }
    // Recalculate totals (simplified)
    currentCart.subtotal = currentCart.items.reduce(
      (acc, item) => acc + item.product.price * item.quantity,
      0
    );
    currentCart.total = currentCart.subtotal; // Add tax/shipping later

    return currentCart;
  };

  // Helper for guest cart: Update
  const updateGuestQuantity = (itemId, quantity) => {
    const currentCart = JSON.parse(
      localStorage.getItem("cart") || JSON.stringify(cart)
    );
    const itemIndex = currentCart.items.findIndex((i) => i._id === itemId);

    if (itemIndex > -1) {
      currentCart.items[itemIndex].quantity = quantity;
      // Recalculate totals (simplified)
      currentCart.subtotal = currentCart.items.reduce(
        (acc, item) => acc + item.product.price * item.quantity,
        0
      );
      currentCart.total = currentCart.subtotal;
    }
    return currentCart;
  };

  // Helper for guest cart: Remove
  const removeGuestItem = (itemId) => {
    const currentCart = JSON.parse(
      localStorage.getItem("cart") || JSON.stringify(cart)
    );
    currentCart.items = currentCart.items.filter((i) => i._id !== itemId);
    // Recalculate totals (simplified)
    currentCart.subtotal = currentCart.items.reduce(
      (acc, item) => acc + item.product.price * item.quantity,
      0
    );
    currentCart.total = currentCart.subtotal;
    return currentCart;
  };

  const addItem = (product, quantity, variant) => {
    const action = isAuthenticated
      ? () => addItemToCart(product._id, quantity, variant)
      : () => addGuestItem(product, quantity, variant);

    return handleCartAction(action, "Item added to cart"); // <--- Added return
  };

  const updateQuantity = (itemId, quantity) => {
    const action = isAuthenticated
      ? () => updateItemQuantity(itemId, quantity)
      : () => updateGuestQuantity(itemId, quantity);

    return handleCartAction(action, "Cart updated"); // <--- Added return
  };

  const removeItem = (itemId) => {
    const action = isAuthenticated
      ? () => removeItemFromCart(itemId)
      : () => removeGuestItem(itemId);

    return handleCartAction(action, "Item removed from cart"); // <--- Added return
  };

  const clearCart = async () => {
    setIsLoading(true); // Full loading for clear
    try {
      if (isAuthenticated) {
        const response = await apiClearCart();
        setCart(response.cart);
        setCartCount(response.cart.items.length);
      } else {
        const guestCart = {
          items: [],
          subtotal: 0,
          total: 0,
          discount: 0,
          taxPrice: 0,
          shippingPrice: 0,
        };
        setCart(guestCart);
        setCartCount(0);
        localStorage.removeItem("cart");
      }
      toast.success("Cart cleared");
    } catch (err) {
      console.error("Failed to clear cart:", err);
      toast.error(
        err.response?.data?.message || err.message || "Could not clear cart"
      );
    }
    setIsLoading(false);
  };

  const applyCoupon = async (couponCode) => {
    if (!isAuthenticated) {
      toast.error("You must be logged in to apply coupons.");
      return;
    }
    setIsUpdating(true);
    try {
      const response = await apiApplyCoupon(couponCode);
      setCart(response.cart);
      toast.success(response.message || "Coupon applied!");
    } catch (err) {
      // <--- THIS IS THE FIX (Removed the extra 'H')
      console.error("Failed to apply coupon:", err);
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Invalid or expired coupon"
      );
    }
    setIsUpdating(false);
  };

  const removeCoupon = async () => {
    if (!isAuthenticated) return;
    setIsUpdating(true);
    try {
      const response = await apiRemoveCoupon();
      setCart(response.cart);
      toast.success("Coupon removed");
    } catch (err) {
      console.error("Failed to remove coupon:", err);
      toast.error(
        err.response?.data?.message || err.message || "Could not remove coupon"
      );
    }
    setIsUpdating(false);
  };

  // --- THIS IS THE NEW FUNCTION ---
  const isInCart = useCallback(
    (productId) => {
      if (!cart || !cart.items) return false;
      // Check both populated (object) and unpopulated (string) product fields
      return cart.items.some((item) => {
        if (!item.product) return false;
        // Check if product is populated (object) or just an ID (string)
        const id =
          typeof item.product === "object" ? item.product._id : item.product;
        return id === productId;
      });
    },
    [cart]
  );
  // --- END OF NEW FUNCTION ---

  // Calculate derived state for easy consumption
  const subtotal = cart?.subtotal || 0;
  const taxPrice = cart?.taxPrice || 0;
  const shippingPrice = cart?.shippingPrice || 0;
  const discount = cart?.discount || 0;
  const totalPrice = cart?.total || 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        isLoading,
        isUpdating,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        applyCoupon,
        removeCoupon,
        isInCart, // <-- ADDED HERE
        // Pass derived totals
        subtotal,
        taxPrice,
        shippingPrice,
        discount,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
