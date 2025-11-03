// frontend/src/pages/ProductDetail.jsx

import React, { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "react-query";
import { Helmet } from "react-helmet-async";
import { Heart, ChevronDown, Minus, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast"; // <-- NEW IMPORT

// --- API & CONTEXT IMPORTS ---
import productsAPI from "../api/products";
import { useCart } from "../contexts/CartContext";
import { useWishlist } from "../contexts/WishlistContext";
import { useViewHistory } from "../contexts/ViewHistoryContext";

// --- UI COMPONENT IMPORTS ---
import LoadingSpinner from "../components/UI/LoadingSpinner";
import ProductCard from "../components/Products/ProductCard";
import RecentlyViewedProducts from "../components/Products/RecentlyViewedProducts";

// --- OPTIONAL: sample placeholder colors retained for future placeholder logic (NOT used if product.colors exists) ---
const SAMPLE_COLORS = [
  { name: "Collection Navy", hex: "#192437" }, // Deep Navy
  { name: "Charcoal Black", hex: "#222222" }, // Dark Black/Gray
  { name: "Olive Green", hex: "#595941" }, // Muted Olive
  { name: "Desert Gray", hex: "#d3d3d3" }, // gray placeholder
];

/* ---------------------------
   Theme tokens for isolation (Focus on light-gray / monochrome)
   --------------------------- */
const TOKENS = {
  light: {
    pageBg: "#ffffff",
    surface: "#ffffff", // Pure white for clean look
    text: "#000000", // Pure black for strong contrast
    muted: "#6b7280", // Soft gray
    border: "#d1d5db", // Light gray border
    primaryBg: "#d3d3d3", // light gray CTA instead of gold/black
    primaryText: "#0b0b0b", // darker text on CTA (explicitly darker)
    subtle: "#f3f4f6", // Very light gray for accents
    shadow: "none",
    warning: "#ef4444",
    darkElement: "#d3d3d3", // selected size uses light gray
  },
  dark: {
    pageBg: "#0b0b0b",
    surface: "#0f1113",
    text: "#f8fafc",
    muted: "#9ca3af",
    border: "#272b30",
    primaryBg: "#d3d3d3", // keep gray CTA in dark mode too
    primaryText: "#0b0b0b",
    subtle: "#1f2937",
    shadow: "none",
    warning: "#f87171",
    darkElement: "#d3d3d3",
  },
};

/* ---------------------------
   Scoped reset & strong isolation CSS 
   --------------------------- */
const ScopedResetStyles = (tokens) => `
/* ============================
   PRODUCT DETAIL ISOLATION: ALL STYLING LOCAL
   ============================ */
.product-detail-isolated {
  background: ${tokens.pageBg} !important;
  color: ${tokens.text} !important;
  font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
  isolation: isolate !important;
  -webkit-font-smoothing: antialiased !important;
  
  /* Local CSS variables for universal color access */
  --pdt-page-bg: ${tokens.pageBg} !important;
  --pdt-surface: ${tokens.surface} !important;
  --pdt-border: ${tokens.border} !important;
  --pdt-text: ${tokens.text} !important;
  --pdt-muted: ${tokens.muted} !important;
  --pdt-cta: ${tokens.primaryBg} !important;
  --pdt-cta-text: ${tokens.primaryText} !important;
  --pdt-warning: ${tokens.warning} !important;
  --pdt-dark-element: ${tokens.darkElement} !important; 
  --pdt-subtle: ${tokens.subtle} !important;
  box-sizing: border-box !important;
  
  /* ENSURE NO ACCIDENTAL GLOBAL COLOR LEAKS */
  --accent: ${tokens.text} !important; 
  --accent-2: ${tokens.border} !important; 
}

/* Ensure all text uses Inter and simple weights */
.product-detail-isolated *,
.product-detail-isolated h1,
.product-detail-isolated h2,
.product-detail-isolated h3 {
    font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
    font-weight: 400 !important;
    letter-spacing: 0em !important;
}
.product-detail-isolated h1 { font-weight: 600 !important; }

/* Primary CTA - Solid, Simple Light-Gray Button */
.product-detail-isolated .btn-primary-fill {
  background: var(--pdt-cta) !important;
  color: var(--pdt-cta-text) !important; /* dark text inside gray button */
  border-radius: 0px !important; 
  padding: 16px 24px !important; 
  font-size: 14px !important; 
  font-weight: 600 !important;
  letter-spacing: 0.1em !important; 
  text-transform: uppercase !important; 
  border: 1px solid var(--pdt-cta) !important; 
  box-shadow: none !important; 
  transform: none !important;
}
.product-detail-isolated .btn-primary-fill:not([disabled]):hover {
  background: var(--pdt-cta) !important;
  transform: none !important;
  opacity: 0.92;
}

/* size default / active - use light gray for active */
.product-detail-isolated .size-default {
  background: var(--pdt-surface) !important;
  color: var(--pdt-text) !important; /* dark text for size buttons */
  border-radius: 0px !important; 
  padding: 8px 14px !important; 
  border: 1px solid var(--pdt-border) !important;
  font-weight: 400 !important;
  font-size: 13px !important; 
  min-width: 45px; 
  cursor: pointer;
}
.product-detail-isolated .size-default:hover {
    border-color: var(--pdt-text) !important; 
}
.product-detail-isolated .size-active {
  background: var(--pdt-dark-element) !important; 
  color: var(--pdt-cta-text) !important; 
  border: 1px solid var(--pdt-dark-element) !important; 
  box-shadow: none !important; 
  font-weight: 500 !important; 
  cursor: pointer;
  
  /* Add styles from .size-default that are needed */
  border-radius: 0px !important; 
  padding: 8px 14px !important; 
  font-size: 13px !important; 
  min-width: 45px;
}

/* Color Swatch Styling */
.product-detail-isolated .color-swatch-container {
    display: flex;
    gap: 10px;
}
.product-detail-isolated .color-swatch {
    width: 44px;
    height: 44px;
    border-radius: 6px; /* Slight rounding for swatches */
    border: 1px solid var(--pdt-border);
    cursor: pointer;
    padding: 2px; /* Inner padding for border effect */
    transition: transform 150ms ease, box-shadow 150ms ease;
    background: transparent;
}
.product-detail-isolated .color-swatch-inner {
    width: 100%;
    height: 100%;
    border-radius: 4px; /* Slightly less than outer */
    box-shadow: inset 0 0 0 1px rgba(0,0,0,0.05); /* subtle inner shadow */
}

.product-detail-isolated .color-swatch:hover {
    transform: scale(1.05);
}

.product-detail-isolated .color-swatch-active {
    border: 2px solid var(--pdt-text); /* Stronger border for active state */
    box-shadow: 0 0 0 1px var(--pdt-text);
    transform: scale(1.05);
}

/* New Gallery Image Block Styles */
.product-detail-isolated .pdt-gallery-image-wrapper {
    position: relative !important;
    width: 100% !important;
    aspect-ratio: 4 / 5 !important; 
    background: var(--pdt-subtle) !important; 
    overflow: hidden !important;
    border: 1px solid var(--pdt-border) !important;
}
.product-detail-isolated .pdt-gallery-image {
    width: 100% !important;
    height: 100% !important;
    object-fit: cover !important; /* Ensures image fills block */
    object-position: center !important;
    transition: opacity 300ms ease !important;
}
.product-detail-isolated .pdt-gallery-image:hover {
    opacity: 0.9 !important;
}

/* Swipeable gallery - mobile */
@media (max-width: 1023px) {
  .pdt-swipe-outer { display: block !important; overflow: hidden; padding: 0 12px; }
  .pdt-swipe-inner { display:flex; gap:12px; will-change: transform; padding: 8px 0; }
  .pdt-swipe-inner img { width: 90vw; flex-shrink: 0; object-fit: cover; border: 1px solid var(--pdt-border); border-radius: 4px; }
  .pdt-gallery-col { display: none !important; } /* hide stacked gallery on mobile */
}

/* hide swipe on desktop */
@media (min-width: 1024px) {
  .pdt-swipe-outer { display: none !important; }
}

/* accordions - MINIMALIST UNDERLINE STYLE */
.product-detail-isolated .pdt-accordion {
  margin-top: 0px !important; 
  padding: 0px 0 !important;
  border-top: none !important; 
  border-bottom: 1px solid var(--pdt-border) !important; 
  color: var(--pdt-text) !important;
}
.product-detail-isolated .pdt-accordion:last-child {
    border-bottom: 1px solid var(--pdt-border) !important; 
}
.product-detail-isolated .pdt-accordion .summary-btn {
  padding: 16px 0px !important; 
  color: var(--pdt-text) !important;
  cursor: pointer;
  background: var(--pdt-cta) !important; /* Use light gray */
  color: var(--pdt-cta-text) !important;
  border-radius: 6px !important;
  border: 1px solid var(--pdt-cta) !important;
}

/* Better Scrollbar Styles */
.product-detail-isolated .pdt-sticky-container::-webkit-scrollbar {
    width: 8px !important;
    height: 8px !important;
    background-color: var(--pdt-surface) !important;
}
.product-detail-isolated .pdt-sticky-container::-webkit-scrollbar-thumb {
    background-color: var(--pdt-border) !important;
    border-radius: 4px !important;
}
.product-detail-isolated .pdt-sticky-container::-webkit-scrollbar-thumb:hover {
    background-color: var(--pdt-muted) !important;
}
.product-detail-isolated .pdt-sticky-container::-webkit-scrollbar-corner {
    background-color: var(--pdt-surface) !important;
}

/* Fix ProductCard hover */
.product-detail-isolated .related-grid a:hover img {
    opacity: 1 !important;
}
.product-detail-isolated .related-grid a .quick-add-overlay,
.product-detail-isolated .related-grid a:hover .quick-add-overlay {
    background: transparent !important;
    opacity: 0 !important;
    display: none !important;
}
.product-detail-isolated .related-grid a:hover .quick-add-button-wrapper {
    display: flex !important;
    flex-direction: column !important;
    justify-content: center !important;
    align-items: center !important;
    opacity: 1 !important;
    pointer-events: auto !important;
    background: transparent !important;
}
.product-detail-isolated .related-grid a:hover {
    background: var(--pdt-surface) !important;
}


/* ============================
   LAYOUT STYLES
   ============================ */
@media (min-width: 1024px) {
    .pdt-main-grid {
        display: grid !important;
        grid-template-columns: 1fr 1fr !important; 
        gap: 80px !important; 
    }
    .pdt-sticky-container {
        position: sticky !important;
        top: 40px !important; 
        height: calc(100vh - 80px) !important;
        overflow-y: auto !important;
        padding-top: 0px !important; 
        scrollbar-gutter: stable !important;
    }
    .pdt-gallery-col {
        padding-top: 0px !important; 
        height: auto !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 20px !important;
    }
    .pdt-desktop-qty-cta {
        display: flex !important;
    }
    .pdt-fixed-cta {
        display: none !important;
    }
}
@media (max-width: 1023px) {
    .pdt-main-grid {
        display: flex !important;
        flex-direction: column !important;
        gap: 30px !important;
    }
    .pdt-fixed-cta {
        display: none; /* Hide by default, show with inline style */
    }
    .pdt-main-content-wrapper {
        padding-bottom: 80px !important; 
    }
}
`;

/* ---------------------------
   Accordion component 
   --------------------------- */
function Accordion({ title, defaultOpen = false, children, tokens }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="pdt-accordion">
      <button
        className="summary-btn"
        onClick={() => setOpen((s) => !s)}
        aria-expanded={open}
        style={{
          color: tokens.text,
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: tokens.primaryBg,
          border: "none",
          padding: "16px 0px",
          cursor: "pointer",
          borderRadius: 6,
        }}
      >
        <span
          style={{
            fontSize: 14,
            fontWeight: 600,
            letterSpacing: "0.05em",
            textTransform: "uppercase",
            color: tokens.primaryText,
          }}
        >
          {title}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          style={{ color: tokens.primaryText, display: "inline-flex" }}
        >
          <ChevronDown size={18} />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            style={{ overflow: "hidden" }}
          >
            <div
              style={{
                padding: "8px 0px 16px 0px",
                color: tokens.muted,
                lineHeight: 1.6,
                fontSize: 14,
              }}
            >
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------------------
   MAIN Component
   --------------------------- */
export default function ProductDetail() {
  const { slug } = useParams(); // Fixed syntax error

  const { addViewedProduct } = useViewHistory();

  const {
    data: productData,
    isLoading,
    isError,
  } = useQuery(
    ["productDetail", slug],
    () => productsAPI.getProductBySlug(slug),
    {
      enabled: !!slug,
      staleTime: 1000 * 60 * 5,
      onSuccess: (data) => {
        const productId = data?.data?.product?._id;
        if (productId) {
          addViewedProduct(productId);
        }
      },
    }
  );

  const product = productData?.data?.product;

  const { data: relatedProductsData } = useQuery(
    ["relatedProducts", product?._id],
    () => productsAPI.getRelatedProducts(product._id),
    { enabled: !!product }
  );
  const relatedProducts = relatedProductsData?.data?.products || [];

  const { addItem } = useCart();
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist();

  // images come as [{ url: '...' }, ...] per your code base
  const IMAGES =
    product?.images && product.images.length
      ? product.images.map((img) => img.url)
      : ["/images/placeholder.jpg"];

  const availableSizes = product?.sizes || ["XS", "S", "M", "L", "XL", "XXL"];

  const onWishlist = product ? isInWishlist(product._id) : false;

  // --- STATE VARIABLES ---
  // initialize selectedColor from product.colors if available, else fallback empty
  const [selectedColor, setSelectedColor] = useState(
    () => (product?.colors && product.colors[0]?.name) || null
  );

  const [isDesktopLayout, setIsDesktopLayout] = useState(
    typeof window !== "undefined"
      ? window.matchMedia("(min-width: 1024px)").matches
      : true
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const updateLayout = () => setIsDesktopLayout(mediaQuery.matches);
    // matchMedia API support for addEventListener vs addListener
    if (mediaQuery.addEventListener)
      mediaQuery.addEventListener("change", updateLayout);
    else mediaQuery.addListener(updateLayout);
    updateLayout();
    return () => {
      if (mediaQuery.removeEventListener)
        mediaQuery.removeEventListener("change", updateLayout);
      else mediaQuery.removeListener(updateLayout);
    };
  }, []);

  useEffect(() => {
    // when product loads, if no selectedColor, pick first real color if available
    if (product && (selectedColor === null || selectedColor === undefined)) {
      if (product.colors && product.colors.length) {
        setSelectedColor(product.colors[0].name);
      } else {
        // you have a SAMPLE_COLORS placeholder available to use later
        setSelectedColor(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product]);

  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState(null);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [showSizeWarning, setShowSizeWarning] = useState(false);

  // ===================================
  // ===           FIX START         ===
  // ===================================
  //
  // All local toast state and components have been removed.
  // We will use the global `toast` from `react-hot-toast` for the size warning.
  //
  // ===================================
  // ===           FIX END           ===
  // ===================================

  const [isDark, setIsDark] = useState(
    typeof document !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : false
  );
  const tokens = isDark ? TOKENS.dark : TOKENS.light;

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const mo = new MutationObserver(() =>
      setIsDark(root.classList.contains("dark"))
    );
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  async function handleAddToCart() {
    if (!selectedSize) {
      // ===================================
      // ===           FIX START         ===
      // ===================================
      //
      // Changed `pushToast` to `toast.error`
      //
      toast.error("Please select a size.");
      // ===================================
      // ===           FIX END           ===
      // ===================================
      setShowSizeWarning(true);
      setTimeout(() => setShowSizeWarning(false), 2000);
      return;
    }
    if (adding || justAdded) return; // Prevent double-click
    setAdding(true);
    try {
      const variant = { name: "Size", value: selectedSize };
      await addItem(product, quantity, variant);

      // ===================================
      // ===           FIX START         ===
      // ===================================
      //
      // Removed `pushToast` for success and error.
      // The `addItem` function from CartContext already shows a toast.
      // This prevents duplicate "Added to Bag" messages.
      //
      // ===================================
      // ===           FIX END           ===
      // ===================================

      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1700);
    } catch (err) {
      // Error toast is already handled by CartContext
    }
    setAdding(false);
  }

  // Helper for keyboard 'click'
  const handleKeyboardClick = (callback) => (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      callback();
    }
  };

  async function toggleWishlist() {
    try {
      if (!product) return;
      if (onWishlist) {
        await removeFromWishlist(product._id);
        // --- TOAST REMOVED --- (WishlistContext handles this)
      } else {
        await addToWishlist(product._id);
        // --- TOAST REMOVED --- (WishlistContext handles this)
      }
    } catch (err) {
      // --- TOAST REMOVED --- (WishlistContext handles this)
    }
  }

  // --- MOBILE SWIPE: compute drag constraint width dynamically ---
  const swipeInnerRef = useRef(null);
  const [swipeConstraint, setSwipeConstraint] = useState(0);

  useEffect(() => {
    function updateConstraint() {
      if (!swipeInnerRef.current) return;
      // each item width equals approx 90vw (CSS). compute full width minus viewport
      const itemWidth =
        Math.round(
          (typeof window !== "undefined" ? window.innerWidth : 375) * 0.9
        ) + 12; // +gap
      const total = Math.max(
        0,
        IMAGES.length * itemWidth -
          (typeof window !== "undefined" ? window.innerWidth : 375)
      );
      setSwipeConstraint(total);
    }
    updateConstraint();
    window.addEventListener("resize", updateConstraint);
    return () => window.removeEventListener("resize", updateConstraint);
  }, [IMAGES.length]);

  if (isLoading) {
    return (
      <div
        className="product-detail-isolated"
        style={{ background: tokens.pageBg }}
      >
        <style>{ScopedResetStyles(tokens)}</style>
        <div
          style={{
            minHeight: "60vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <LoadingSpinner size="large" />
          <p style={{ marginTop: 20, color: tokens.muted, fontSize: 16 }}>
            Loading product details...
          </p>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div
        className="product-detail-isolated"
        style={{ background: tokens.pageBg }}
      >
        <style>{ScopedResetStyles(tokens)}</style>
        <div style={{ padding: 40, color: tokens.text, textAlign: "center" }}>
          <h2 style={{ fontSize: 28, fontWeight: 700 }}>
            ⚠️ Product Not Found
          </h2>
          <p style={{ color: tokens.muted, marginTop: 12 }}>
            We couldn't find that product.
          </p>
          <div style={{ marginTop: 30 }}>
            <Link to="/shop" style={{ textDecoration: "none" }}>
              <div
                className="btn-primary-fill"
                style={{
                  display: "inline-block",
                  background: tokens.primaryBg,
                  color: tokens.primaryText,
                  borderRadius: "0px",
                  padding: "16px 24px",
                  fontSize: "14px",
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  border: `1px solid ${tokens.primaryBg}`,
                }}
              >
                Continue Shopping
              </div>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // RENDER
  return (
    <div
      className="product-detail-isolated"
      style={{ background: tokens.pageBg }}
    >
      <Helmet>
        <title>{product.name} - Luxe Heritage</title>
      </Helmet>

      <style>{ScopedResetStyles(tokens)}</style>

      {/* <Toasts toasts={toasts} /> <-- REMOVED */}

      <div
        className="pdt-main-content-wrapper"
        style={{ maxWidth: 1240, margin: "0 auto", padding: "48px 0 24px" }}
      >
        {/* === MAIN PRODUCT GRID (50/50 Layout) === */}
        <div
          className="pdt-main-grid"
          style={{ "--image-count": IMAGES.length }}
        >
          {/* Desktop stacked gallery (shown on desktop) */}
          <div className="pdt-gallery-col">
            {IMAGES.map((src, i) => (
              <div key={i} className="pdt-gallery-image-wrapper">
                <img
                  src={src}
                  alt={`${product.name} ${i + 1}`}
                  className="pdt-gallery-image"
                  loading={i > 0 ? "lazy" : "eager"}
                />
              </div>
            ))}
          </div>

          {/* Mobile swipeable gallery (hidden on desktop via CSS above) */}
          <div className="pdt-swipe-outer" aria-hidden={isDesktopLayout}>
            <motion.div
              ref={swipeInnerRef}
              className="pdt-swipe-inner"
              drag="x"
              dragConstraints={{ left: -swipeConstraint, right: 0 }}
              dragElastic={0.12}
              dragTransition={{ bounceStiffness: 600, bounceDamping: 30 }}
              whileTap={{ cursor: "grabbing" }}
              transition={{ type: "spring", stiffness: 280, damping: 28 }}
            >
              {IMAGES.map((src, idx) => (
                <img
                  key={`sw-${idx}`}
                  src={src}
                  alt={`${product.name} ${idx + 1}`}
                  style={{
                    width: "90vw",
                    display: "block",
                    borderRadius: 6,
                  }}
                />
              ))}
            </motion.div>
          </div>

          {/* Right Column (Sticky Container) */}
          <div className="pdt-sticky-container">
            <aside className="pdt-card">
              {/* Product Info */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 18,
                  alignItems: "center",
                  paddingBottom: 15,
                  borderBottom: `1px solid ${tokens.border}`,
                  marginBottom: 15,
                }}
              >
                <div>
                  <div
                    style={{
                      color: tokens.text,
                      fontSize: 12,
                      letterSpacing: "0.15em",
                      textTransform: "uppercase",
                      fontWeight: 600,
                      marginBottom: 5,
                    }}
                  >
                    {product.brand || "POLO RALPH LAUREN"}
                  </div>

                  <h1
                    style={{
                      fontSize: 24,
                      fontWeight: 600,
                      color: tokens.text,
                      lineHeight: 1.2,
                      textTransform: "uppercase",
                    }}
                  >
                    {product.name}
                  </h1>
                </div>

                {/* --- wishlist heart --- */}
                <motion.div
                  role="button"
                  tabIndex={0}
                  onKeyDown={handleKeyboardClick(toggleWishlist)}
                  whileTap={{ scale: 0.9 }}
                  onClick={toggleWishlist}
                  aria-label={
                    onWishlist ? "Remove from wishlist" : "Add to wishlist"
                  }
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    border: "none",
                    background: "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    cursor: "pointer",
                  }}
                >
                  <Heart
                    size={20}
                    color={onWishlist ? tokens.warning : tokens.muted}
                    fill={onWishlist ? tokens.warning : "none"}
                  />
                </motion.div>
              </div>

              {/* Price */}
              <div
                style={{
                  paddingBottom: 20,
                  marginBottom: 10,
                }}
              >
                <div
                  style={{
                    fontSize: 24,
                    fontWeight: 500,
                    color: tokens.text,
                    letterSpacing: "0.01em",
                  }}
                >
                  {product.price.toLocaleString("en-IN", {
                    style: "currency",
                    currency: "INR",
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div
                  style={{ marginTop: 5, color: tokens.muted, fontSize: 13 }}
                >
                  MRP incl. of all taxes
                </div>
              </div>

              {/* Color Swatch Selector */}
              <div
                style={{
                  marginTop: 20,
                  paddingBottom: 20,
                  borderBottom: `1px solid ${tokens.border}`,
                }}
              >
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: tokens.text,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    marginBottom: 10,
                    display: "flex",
                    alignItems: "baseline",
                  }}
                >
                  Color:{" "}
                  <span style={{ fontWeight: 400, marginLeft: 8 }}>
                    {selectedColor ||
                      (product.colors && product.colors[0]?.name) ||
                      "—"}
                  </span>
                </div>

                <div className="color-swatch-container">
                  {/* use product.colors if available, otherwise fall back to SAMPLE_COLORS placeholder */}
                  {(product?.colors && product.colors.length
                    ? product.colors
                    : SAMPLE_COLORS
                  ).map((color) => (
                    <motion.div
                      role="button"
                      tabIndex={0}
                      key={color.name}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setSelectedColor(color.name)}
                      onKeyDown={handleKeyboardClick(() =>
                        setSelectedColor(color.name)
                      )}
                      aria-label={`Select color ${color.name}`}
                      className={`color-swatch ${
                        selectedColor === color.name
                          ? "color-swatch-active"
                          : ""
                      }`}
                    >
                      <div
                        className="color-swatch-inner"
                        style={{ backgroundColor: color.hex || "#e5e5e5" }}
                      />
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Sizes */}
              <div style={{ marginTop: 20 }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 400,
                    color: tokens.text,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    marginBottom: 10,
                  }}
                >
                  Size{" "}
                  <span
                    style={{
                      color: showSizeWarning ? tokens.warning : tokens.muted,
                      marginLeft: 5,
                    }}
                  >
                    *
                  </span>
                  <span
                    style={{
                      color: tokens.muted,
                      fontSize: 12,
                      marginLeft: 15,
                      textDecoration: "underline",
                      cursor: "pointer",
                    }}
                  >
                    Size Chart
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    flexWrap: "wrap",
                    marginBottom: 15,
                  }}
                >
                  {availableSizes.map((s) => (
                    <motion.div
                      role="button"
                      tabIndex={0}
                      key={s}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setSelectedSize(s);
                        setShowSizeWarning(false);
                      }}
                      onKeyDown={handleKeyboardClick(() => {
                        setSelectedSize(s);
                        setShowSizeWarning(false);
                      })}
                      className={`${
                        selectedSize === s ? "size-active" : "size-default"
                      } ${
                        showSizeWarning && selectedSize !== s
                          ? "size-required"
                          : ""
                      }`}
                    >
                      {s}
                    </motion.div>
                  ))}
                </div>

                <div
                  style={{ color: tokens.muted, fontSize: 12, marginTop: 10 }}
                >
                  Model wears M. For a relaxed fit choose your usual size.
                </div>
              </div>

              {/* =================================
                === STYLING FIX (DESKTOP) START ===
                =================================
              */}
              <div
                style={{
                  marginTop: 30,
                  display: isDesktopLayout ? "flex" : "none",
                  gap: 16,
                  alignItems: "stretch",
                  paddingBottom: 20,
                  borderBottom: `1px solid ${tokens.border}`,
                }}
              >
                {/* --- QTY WRAPPER (This is a div, should be OK) --- */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "stretch",
                    flexShrink: 0,
                    border: `1px solid ${tokens.border}`,
                    borderRadius: "0px",
                    overflow: "hidden",
                  }}
                >
                  {/* --- QTY BUTTON (CHANGED TO DIV) --- */}
                  <motion.div
                    role="button"
                    tabIndex={0}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    onKeyDown={handleKeyboardClick(() =>
                      setQuantity((q) => Math.max(1, q - 1))
                    )}
                    aria-label="Decrease quantity"
                    style={{
                      padding: "10px 14px",
                      border: "none",
                      background: `${tokens.surface}`,
                      color: `${tokens.text}`, // darker qty text
                      fontWeight: "400",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <Minus size={16} />
                  </motion.div>

                  {/* --- QTY DISPLAY (This is a div, should be OK) --- */}
                  <div
                    style={{
                      padding: "10px 14px",
                      fontWeight: "400",
                      fontSize: "16px",
                      color: `${tokens.text}`, // darker qty text
                      borderLeft: `1px solid ${tokens.border}`,
                      borderRight: `1px solid ${tokens.border}`,
                      minWidth: "40px",
                      background: `${tokens.surface}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {quantity}
                  </div>

                  {/* --- QTY BUTTON (CHANGED TO DIV) --- */}
                  <motion.div
                    role="button"
                    tabIndex={0}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setQuantity((q) => q + 1)}
                    onKeyDown={handleKeyboardClick(() =>
                      setQuantity((q) => q + 1)
                    )}
                    aria-label="Increase quantity"
                    style={{
                      padding: "10px 14px",
                      border: "none",
                      background: `${tokens.surface}`,
                      color: `${tokens.text}`, // darker qty text
                      fontWeight: "400",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <Plus size={16} />
                  </motion.div>
                </div>

                {/* --- CTA BUTTON (CHANGED TO DIV) --- */}
                <motion.div
                  role="button"
                  tabIndex={0}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleAddToCart}
                  onKeyDown={handleKeyboardClick(handleAddToCart)}
                  aria-disabled={!selectedSize || adding || justAdded}
                  style={{
                    flex: "1",
                    minHeight: "44px",
                    background: `${tokens.primaryBg}`,
                    color: `${tokens.primaryText}`, // dark text inside gray CTA
                    borderRadius: "0px",
                    padding: "16px 24px",
                    fontSize: "14px",
                    fontWeight: 600,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    border: `1px solid ${tokens.primaryBg}`,
                    boxShadow: "none",
                    transform: "none",
                    cursor:
                      adding || justAdded || !selectedSize
                        ? "not-allowed"
                        : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: adding || justAdded || !selectedSize ? 0.7 : 1,
                  }}
                >
                  {adding ? "ADDING..." : justAdded ? "ADDED" : "ADD TO BAG"}
                </motion.div>
              </div>
              {/* ===============================
                === STYLING FIX (DESKTOP) END ===
                ===============================
              */}

              <div
                style={{
                  color: tokens.muted,
                  fontSize: 13,
                  marginTop: 15,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  fontWeight: 500,
                }}
              >
                Free Standard Delivery on All Orders
              </div>

              {/* Accordions */}
              <div style={{ marginTop: 20 }}>
                <Accordion title="Description" defaultOpen tokens={tokens}>
                  <p
                    style={{
                      whiteSpace: "pre-wrap",
                      marginTop: 6,
                      fontSize: 14,
                      color: tokens.muted,
                    }}
                  >
                    {product.description ||
                      "Blending a heritage sensibility with functional design, this versatile coat offers protection from chilly and rainy weather thanks to 650-fill-power down fill and water-repellent twill. Drawstrings on the hood and waist provide a customizable fit, while grommets on the hood ensure breathability."}
                  </p>
                </Accordion>
                <Accordion title="Color, Material & Care" tokens={tokens}>
                  <ul
                    style={{
                      paddingLeft: 16,
                      marginTop: 6,
                      color: tokens.muted,
                      fontSize: 14,
                    }}
                  >
                    <li>
                      <strong>Color:</strong>{" "}
                      {product.color ||
                        (product.colors && product.colors[0]?.name) ||
                        "N/A"}
                    </li>
                    <li>
                      <strong>Material:</strong> {product.material || "N/A"}
                    </li>
                    <li>
                      <strong>Fabric Composition:</strong>{" "}
                      {product.fabricComposition || "N/A"}
                    </li>
                    <li>
                      <strong>Care:</strong> {product.care || "Dry clean only"}
                    </li>
                  </ul>
                </Accordion>
                <Accordion title="Shipping & Returns" tokens={tokens}>
                  <p
                    style={{ marginTop: 6, color: tokens.muted, fontSize: 14 }}
                  >
                    Enjoy free shipping on all standard orders. Returns accepted
                    within 30 days of purchase.
                  </p>
                </Accordion>
              </div>
            </aside>
          </div>
        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <div style={{ marginTop: 100 }}>
            <h2
              style={{
                textAlign: "center",
                fontSize: 22,
                fontWeight: 600,
                color: tokens.text,
                marginBottom: 30,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
              }}
            >
              Related Styles
            </h2>
            <div
              className="related-grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 24,
              }}
            >
              {relatedProducts.map((r) => (
                <div key={r._id}>
                  <ProductCard product={r} tokens={tokens} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recently Viewed Products */}
        {product?._id && (
          <RecentlyViewedProducts
            tokens={tokens}
            currentProductId={product._id}
          />
        )}
      </div>

      {/* ===============================
        === STYLING FIX (MOBILE) START ===
        ===============================
      */}
      <div
        style={{
          display: isDesktopLayout ? "none" : "flex",
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          background: `${tokens.pageBg}`,
          borderTop: `1px solid ${tokens.border}`,
          padding: "12px",
          gap: "12px",
          zIndex: 100,
          alignItems: "stretch",
        }}
      >
        {/* --- MOBILE SELECT (This is a select, not a button, should be OK) --- */}
        <select
          value={selectedSize || ""}
          onChange={(e) => {
            setSelectedSize(e.target.value);
            setShowSizeWarning(false);
          }}
          style={{
            borderColor: showSizeWarning ? tokens.warning : tokens.border,
            backgroundColor: tokens.surface,
            color: selectedSize ? tokens.text : tokens.muted,
            borderWidth: "1px",
            borderStyle: "solid",
            borderRadius: "0px",
            padding: "0 12px",
            fontSize: "14px",
            fontWeight: "600",
            cursor: "pointer",
          }}
        >
          <option value="" disabled>
            SIZE
          </option>
          {availableSizes.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        {/* --- MOBILE CTA BUTTON (CHANGED TO DIV) --- */}
        <motion.div
          role="button"
          tabIndex={0}
          whileTap={{ scale: 0.98 }}
          onClick={handleAddToCart}
          onKeyDown={handleKeyboardClick(handleAddToCart)}
          aria-disabled={!selectedSize || adding || justAdded}
          style={{
            flex: 1,
            minHeight: 44,
            background: `${tokens.primaryBg}`,
            color: `${tokens.primaryText}`, // darker text inside gray button
            borderRadius: "0px",
            padding: "16px 24px",
            fontSize: 14,
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            border: `1px solid ${tokens.primaryBg}`,
            boxShadow: "none",
            transform: "none",
            cursor:
              adding || justAdded || !selectedSize ? "not-allowed" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: adding || justAdded || !selectedSize ? 0.7 : 1,
          }}
        >
          {adding ? "ADDING..." : justAdded ? "ADDED" : "ADD TO BAG"}
        </motion.div>
      </div>
      {/* =============================
        === STYLING FIX (MOBILE) END ===
        =============================
      */}
    </div>
  );
}
