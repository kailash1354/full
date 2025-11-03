// frontend/src/pages/Wishlist.jsx
import React, { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import {
  Heart,
  ArrowLeft,
  Trash2,
  ShoppingBag,
  Loader,
  Edit3,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useWishlist } from "../contexts/WishlistContext";
import { useCart } from "../contexts/CartContext";
import LoadingSpinner from "../components/UI/LoadingSpinner";
import toast from "react-hot-toast";
// Note: You will need to create this modal component
// import WishlistEditModal from "../components/Wishlist/WishlistEditModal";

const Wishlist = () => {
  const {
    wishlist,
    loading,
    removeFromWishlist,
    clearWishlist,
    updateWishlistItem,
  } = useWishlist();
  const { addToCart, isInCart } = useCart();
  const [clearing, setClearing] = useState(false);

  // State for the edit modal
  // const [editingItem, setEditingItem] = useState(null);

  // This assumes your context returns wishlist.items
  const wishlistItems = wishlist?.items || [];

  const handleClearWishlist = async () => {
    setClearing(true);
    await clearWishlist();
    setClearing(false);
  };

  if (loading && !wishlist) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>My Wishlist - Luxe Heritage</title>
        <meta name="description" content="View and manage your saved items." />
      </Helmet>

      {/* <WishlistEditModal 
        item={editingItem} 
        onClose={() => setEditingItem(null)} 
        onSave={updateWishlistItem}
      />
      */}

      <div className="min-h-screen py-12 md:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex justify-between items-center mb-6"
          >
            <h1 className="text-3xl md:text-4xl font-heading text-primary">
              My Wishlist
            </h1>
            <Link
              to="/shop"
              className="text-sm font-medium text-muted hover:text-primary transition-colors flex items-center"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Continue Shopping
            </Link>
          </motion.div>

          {wishlistItems.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center bg-surface p-12 rounded-lg shadow-sm"
            >
              <Heart className="w-16 h-16 text-muted mx-auto mb-6" />
              <h2 className="text-2xl font-semibold text-primary mb-2">
                Your wishlist is empty
              </h2>
              <p className="text-muted mb-8">
                Save your favorite items here to view them later.
              </p>
              <Link to="/shop" className="btn-luxury btn-luxury-primary">
                Discover Products
              </Link>
            </motion.div>
          ) : (
            <>
              <div className="flex justify-end mb-4">
                <button
                  onClick={handleClearWishlist}
                  disabled={clearing}
                  className="text-sm font-medium text-red-500 hover:text-red-700 disabled:text-gray-400 flex items-center"
                >
                  {clearing ? (
                    <Loader className="w-4 h-4 mr-1.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4 mr-1.5" />
                  )}
                  Clear Wishlist
                </button>
              </div>

              <motion.div
                layout
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                <AnimatePresence>
                  {wishlistItems.map((item) => (
                    <WishlistItem
                      key={item.product._id}
                      item={item}
                      removeFromWishlist={removeFromWishlist}
                      // onEdit={() => setEditingItem(item)}
                      addToCart={addToCart}
                      isInCart={isInCart(item.product._id)}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            </>
          )}
        </div>
      </div>
    </>
  );
};

// --- Sub-component for Wishlist Item ---

const WishlistItem = ({
  item,
  removeFromWishlist,
  onEdit,
  addToCart,
  isInCart,
}) => {
  const [loading, setLoading] = useState(null); // 'remove', 'move'
  const product = item.product;

  const handleRemove = async () => {
    setLoading("remove");
    try {
      await removeFromWishlist(product._id);
      toast.success("Removed from wishlist");
    } catch (e) {
      toast.error("Failed to remove item");
      setLoading(null);
    }
  };

  const handleMoveToCart = async () => {
    if (isInCart) {
      toast.success("Item is already in your cart");
      return;
    }
    setLoading("move");
    try {
      // Note: Your backend also supports `moveWishlistItemToCart`
      // which would also remove it from the wishlist.
      // We use `addToCart` for simplicity here.
      await addToCart(product._id);
      toast.success("Added to cart");
    } catch (e) {
      toast.error("Failed to add to cart");
    } finally {
      setLoading(null);
    }
  };

  if (!product) {
    return null; // Handle case where product was deleted
  }

  const imageUrl = product.images?.[0]?.url || "/images/placeholder.jpg";

  return (
    <motion.div
      layout
      animate={{ opacity: 1, scale: 1 }}
      initial={{ opacity: 0, scale: 0.95 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
      className="bg-surface rounded-lg shadow-sm overflow-hidden flex flex-col"
    >
      <div className="relative">
        <Link to={`/product/${product.slug}`}>
          <img
            src={imageUrl}
            alt={product.name}
            className="w-full h-64 object-cover"
          />
        </Link>
        <button
          onClick={handleRemove}
          disabled={loading === "remove"}
          className="absolute top-3 right-3 p-1.5 bg-black/30 text-white rounded-full hover:bg-black/50 transition-colors z-10 disabled:opacity-50"
          aria-label="Remove from wishlist"
        >
          {loading === "remove" ? (
            <Loader className="w-4 h-4 animate-spin" />
          ) : (
            <X className="w-4 h-4" />
          )}
        </button>
      </div>

      <div className="p-4 flex flex-col flex-grow">
        <h3 className="text-base font-medium text-primary hover:underline">
          <Link to={`/product/${product.slug}`}>{product.name}</Link>
        </h3>
        <p className="text-base font-medium text-primary mt-1">
          ₹{product.price.toLocaleString("en-IN")}
        </p>

        {/* Notes and Priority - The Advanced Features */}
        {(item.notes || item.priority) && (
          <div className="mt-3 p-3 bg-background rounded-md border border-[rgb(var(--border))]">
            {item.priority && (
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${
                  item.priority === "high"
                    ? "bg-red-100 text-red-800"
                    : item.priority === "medium"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-blue-100 text-blue-800"
                }`}
              >
                Priority: {item.priority}
              </span>
            )}
            {item.notes && (
              <p className="text-sm text-muted mt-2 italic">"{item.notes}"</p>
            )}
          </div>
        )}

        {/* <button onClick={onEdit} className="text-xs text-blue-500 mt-2 flex items-center">
          <Edit3 className="w-3 h-3 mr-1"/> Edit
        </button> */}

        <div className="mt-4 pt-4 border-t border-[rgb(var(--border))]">
          <button
            onClick={handleMoveToCart}
            disabled={loading === "move" || isInCart}
            className="w-full btn-luxury btn-luxury-primary flex items-center justify-center disabled:opacity-60"
          >
            {loading === "move" ? (
              <Loader className="w-5 h-5 mr-2 animate-spin" />
            ) : (
              <ShoppingBag className="w-5 h-5 mr-2" />
            )}
            {isInCart ? "Already in Cart" : "Add to Cart"}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default Wishlist;
