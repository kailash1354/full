// frontend/src/components/Products/ProductCard.jsx
/* -------------------- V17 (Cart Toggle & Premium Dark Mode) -------------------- */
import React, { useState, useEffect } from "react";
import ReactDOM from "react-dom";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useCart } from "../../contexts/CartContext";
import { useWishlist } from "../../contexts/WishlistContext";
import { useAuth } from "../../contexts/AuthContext";
import { ShoppingBag, Heart, Eye, Star } from "lucide-react";
import toast from "react-hot-toast";

const ProductCard = ({ product }) => {
  const [isHovered, setIsHovered] = useState(false);
  // --- CHANGE: Added cart (full context), removeFromCart, isInCart ---
  const { cart, addToCart, removeFromCart, isInCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { user } = useAuth();

  const isProductInCart = isInCart(product._id);
  const isProductInWishlist = isInWishlist(product._id);

  // --- ROBUST DARK MODE DETECTION ---
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const checkDarkMode = () => {
      setIsDarkMode(document.documentElement.classList.contains("dark"));
    };
    checkDarkMode(); // Run on mount
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);
  // --- END OF FIX ---

  // --- V17 INLINE STYLES (Overrides Global CSS) ---
  const cardStyle = {
    // --- CHANGE: Lighter, more "gray" dark color ---
    backgroundColor: isDarkMode ? "#374151" : "#ffffff", // dark:bg-gray-700
  };
  const titleStyle = {
    color: isDarkMode ? "#f9fafb" : "#1f2937", // dark:text-gray-100
    fontWeight: "500",
    letterSpacing: "0.025em",
  };
  const priceStyle = {
    color: isDarkMode ? "#ffffff" : "#111827", // dark:text-white
    fontWeight: "600",
  };
  const ratingTextStyle = {
    color: isDarkMode ? "#9ca3af" : "#4b5563", // dark:text-gray-400
    fontSize: "0.8rem",
  };
  const comparePriceStyle = {
    color: isDarkMode ? "#4b5563" : "#9ca3af", // dark:text-gray-500
  };

  // --- Bulletproof "Add to Cart" / "Remove" button style ---
  const cartButtonStyle = {
    transition: "background-color 0.2s, color 0.2s, border 0.2s",
    border: "1px solid transparent", // Default border
  };

  if (isProductInCart) {
    // "Remove from Cart" style (Outline button)
    cartButtonStyle.backgroundColor = isDarkMode ? "#374151" : "#ffffff"; // Match card bg
    cartButtonStyle.color = isDarkMode ? "#ffffff" : "#111827"; // Text
    cartButtonStyle.borderColor = isDarkMode ? "#ffffff" : "#111827"; // Border
    cartButtonStyle.cursor = "pointer";
  } else {
    // "Add to Cart" style (Solid button)
    cartButtonStyle.backgroundColor = isDarkMode ? "#ffffff" : "#111827"; // dark:bg-white / bg-black
    cartButtonStyle.color = isDarkMode ? "#111827" : "#ffffff"; // dark:text-black / text-white
    cartButtonStyle.boxShadow =
      "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)";
  }
  // --- END OF STYLES ---

  // --- CHANGE: Renamed to `handleCartToggle` ---
  const handleCartToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      toast.error("Please login to manage your cart");
      return;
    }

    if (isProductInCart) {
      // --- THIS IS THE FIX ---
      // We must find the CART ITEM's ID, not the PRODUCT's ID.
      const cartItem = cart.items.find(
        (item) => item.product._id === product._id
      );
      if (cartItem) {
        const result = await removeFromCart(cartItem._id); // Use cartItem._id
        if (result.success) {
          // toast.success("Removed from cart"); // Toast from context
        }
      }
      // --- END FIX ---
    } else {
      const result = await addToCart(product._id, 1);
      if (result.success) {
        // toast.success("Added to cart"); // Toast from context
      }
    }
  };

  const handleWishlistToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      toast.error("Please login to manage your wishlist");
      return;
    }

    if (isProductInWishlist) {
      const result = await removeFromWishlist(product._id);
      if (result.success) {
        // toast.success("Removed from wishlist");
      }
    } else {
      const result = await addToWishlist(product._id);
      if (result.success) {
        // toast.success("Added to wishlist");
      }
    }
  };

  const handleQuickView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toast.success("Quick view coming soon");
  };

  const discountPercentage = product.compareAtPrice
    ? Math.round(
        ((product.compareAtPrice - product.price) / product.compareAtPrice) *
          100
      )
    : 0;

  const averageRating = product.ratings?.average || 0;
  const reviewCount = product.ratings?.count || 0;

  const imageUrl = product.images?.[0]?.url
    ? `${product.images[0].url}?v=${new Date().getTime()}`
    : "/images/placeholder.jpg";

  return (
    <motion.div
      whileHover={{ y: -5 }}
      className="group relative rounded-lg shadow-md hover:shadow-xl dark:shadow-none transition-all duration-300 overflow-hidden"
      style={cardStyle} // Using inline style
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Product Image */}
      <div className="relative aspect-w-3 aspect-h-4 overflow-hidden">
        {/* --- THIS IS THE KEY FIX ---
           The link MUST use product.slug
        --- */}
        <Link to={`/product/${product.slug}`}>
          {/* Image layer - z-index 10 */}
          <img
            src={imageUrl}
            alt={product.name}
            className="w-full h-64 object-cover transition-transform duration-300 scale-100 group-hover:scale-110 relative z-[10] block"
            onError={(e) => {
              e.currentTarget.src = "/images/placeholder.jpg";
            }}
            style={{ transformOrigin: "center center" }}
          />

          {/* Overlay layer - subtle darkening gradient */}
          <div
            className={`absolute inset-0 transition-opacity duration-300 bg-gradient-to-t from-black/20 via-transparent to-transparent ${
              isHovered ? "opacity-100" : "opacity-0"
            }`}
            style={{
              pointerEvents: "none",
              zIndex: 20,
            }}
          />
        </Link>
        {/* --- END FIX --- */}

        {/* Badges (above overlay) */}
        <div
          className="absolute top-2 left-2 flex flex-col space-y-1"
          style={{ zIndex: 30 }}
        >
          {product.featured && (
            <span className="bg-black text-white text-xs px-2 py-1 rounded">
              Featured
            </span>
          )}
          {discountPercentage > 0 && (
            <span className="bg-red-500 text-white text-xs px-2 py-1 rounded">
              -{discountPercentage}%
            </span>
          )}
        </div>

        {/* Action Buttons (wishlist) - high z-index, <div> wrapper */}
        <div
          className={`absolute top-3 right-3 flex flex-col space-y-2 transition-all duration-300 ${
            isHovered ? "opacity-100 translate-x-0" : "opacity-0 translate-x-3"
          }`}
          style={{
            zIndex: 40,
            pointerEvents: isHovered ? "auto" : "none",
          }}
        >
          {/* --- Using a <div> with no bg/border --- */}
          <div
            onClick={handleWishlistToggle}
            aria-label="Toggle wishlist"
            className="p-2 rounded-full focus:outline-none"
            style={{
              background: "transparent",
              border: "none",
              boxShadow: "none",
              cursor: "pointer",
            }}
          >
            <Heart
              // --- Larger icon (w-5 h-5) ---
              className={`w-5 h-5 drop-shadow-md ${
                isProductInWishlist ? "text-red-500" : "text-white"
              }`}
              fill={isProductInWishlist ? "currentColor" : "none"}
            />
          </div>
        </div>

        {/* Add to Cart Button - high z-index, full-width, high-contrast */}
        <div
          className={`absolute bottom-3 left-3 right-3 transition-all duration-300 ${
            isHovered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
          style={{
            zIndex: 40,
            pointerEvents: isHovered ? "auto" : "none",
          }}
        >
          <button
            // --- CHANGE: Updated handler ---
            onClick={handleCartToggle}
            // --- CHANGE: Removed `disabled` prop ---
            aria-label={isProductInCart ? "Remove from cart" : "Add to cart"}
            // --- CHANGE: Apply inline style ---
            style={cartButtonStyle}
            // --- CHANGE: Removed all conflicting classes ---
            className={`w-full py-2.5 px-4 rounded-lg font-semibold flex items-center justify-center space-x-2 
                        focus:outline-none focus:ring-2 focus:ring-offset-2
                        ${!isProductInCart ? "hover:opacity-90" : ""}
                        ${
                          isDarkMode ? "focus:ring-white" : "focus:ring-black"
                        }`}
          >
            <ShoppingBag className="w-4 h-4" />
            {/* --- CHANGE: Updated text --- */}
            <span>{isProductInCart ? "Remove from Cart" : "Add to Cart"}</span>
          </button>
        </div>
      </div>

      {/* Product Content - Using inline styles */}
      <div className="p-4">
        <h3
          className="text-sm truncate" // text-sm is fine, style handles the rest
          style={titleStyle} // Applied style
        >
          {product.name}
        </h3>
        {/* --- mt-3 for more breathing room --- */}
        <div className="mt-3 flex items-center justify-between">
          <div>
            <div
              className="text-sm" // text-sm is fine, style handles the rest
              style={priceStyle} // Applied style
            >
              ₹{product.price}
            </div>
            {product.compareAtPrice && (
              <div
                className="text-xs line-through"
                style={comparePriceStyle} // Applied style
              >
                ₹{product.compareAtPrice}
              </div>
            )}
          </div>

          <div
            className="flex items-center space-x-1"
            style={ratingTextStyle} // Applied style
          >
            <Star className="w-4 h-4 text-yellow-400" fill="currentColor" />
            <span className="font-medium">{averageRating.toFixed(1)}</span>
            <span className="text-gray-500">({reviewCount})</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;

/* -------------------- ENHANCEMENTS (unchanged) --------------------
   These helpers/components are appended after your original code.
   They do NOT change the original logic. Call them explicitly if you want
   their behaviour (examples below). Keep your original imports/usages unchanged.
---------------------------------------------------------------------------- */

// 1) Responsive image helper (useful if you want to upgrade images without changing existing markup)
export const getResponsiveImageAttrs = (imageUrl) => {
  if (!imageUrl)
    return {
      src: "/images/placeholder.jpg",
      srcSet: "/images/placeholder.jpg 480w",
    };
  return {
    src: imageUrl,
    srcSet: `${imageUrl}?w=480 480w, ${imageUrl}?w=800 800w, ${imageUrl}?w=1200 1200w`,
    sizes: "(max-width: 640px) 100vw, 220px",
  };
};

// 2) QuickViewModal component (opt-in): very small, self-contained modal.
//    To use: import { QuickViewModal } and render in a parent with product prop.

export function QuickViewModal({ product, onClose }) {
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  if (!product) return null;
  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white dark:bg-gray-900 rounded p-6 max-w-3xl w-full z-10">
        <button className="absolute top-3 right-3" onClick={onClose}>
          Close
        </button>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <img
            src={product.images?.[0]?.url || "/images/placeholder.jpg"}
            alt={product.name}
            className="w-full h-80 object-cover"
          />
          <div>
            <h2 className="text-xl font-semibold">{product.name}</h2>
            <p className="mt-2">₹{product.price}</p>
            <p className="text-sm text-gray-600 mt-4">
              {product.shortDescription || product.description?.slice(0, 200)}
            </p>
            <div className="mt-6">
              <button className="px-4 py-2 bg-black text-white rounded mr-2">
                Add to cart
              </button>
              <button className="px-4 py-2 border rounded">View product</button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

// 3) Analytics stub (opt-in). Call trackEvent('add_to_cart', {...}) when you want to record events.
export const trackEvent = (event, payload = {}) => {
  // If GA other analytics is configured, send events here.
  // For now, safe fallback to console so devs can verify events.
  if (window && window.gtag) {
    try {
      window.gtag("event", event, payload);
    } catch (e) {
      // fallback
    }
  } else {
    console.debug("[analytics stub]", event, payload);
  }
};

/* End of ProductCard.jsx enhancements */
