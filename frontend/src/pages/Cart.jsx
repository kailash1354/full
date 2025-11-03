// frontend/src/pages/Cart.jsx
import React, { useState, useRef } from "react"; // <-- 1. Import useRef
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../contexts/CartContext.jsx";
import { FiShoppingCart, FiTrash2 } from "react-icons/fi";
import { BiLoaderAlt } from "react-icons/bi";
import LoadingSpinner from "../components/UI/LoadingSpinner.jsx";

// --- FIX 2: Add Server Base URL (for images) ---
// Make sure VITE_SERVER_BASE_URL=http://localhost:5001 is in your .env file
const SERVER_BASE_URL = import.meta.env.VITE_SERVER_BASE_URL || "";

const Cart = () => {
  const {
    cart,
    cartCount,
    isLoading,
    isUpdating,
    updateQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
    subtotal,
    taxPrice,
    shippingPrice,
    discount,
    totalPrice,
  } = useCart();

  const [coupon, setCoupon] = useState("");
  const navigate = useNavigate();

  // --- FIX 1: Add a ref to store debounce timers ---
  const debounceTimers = useRef({});

  // --- FIX 1: Debounced quantity change function (stops 429 errors) ---
  const handleQuantityChange = (itemId, newQuantityString) => {
    // Clear any existing timer for this specific item
    if (debounceTimers.current[itemId]) {
      clearTimeout(debounceTimers.current[itemId]);
    }

    // Set a new timer to update the quantity after 500ms
    debounceTimers.current[itemId] = setTimeout(() => {
      const newQuantity = parseInt(newQuantityString);
      // Only update if it's a valid number
      if (!isNaN(newQuantity) && newQuantity >= 1) {
        updateQuantity(itemId, newQuantity);
      }
    }, 500); // 500ms delay
  };

  const handleCouponSubmit = (e) => {
    e.preventDefault();
    if (!coupon.trim()) return;
    applyCoupon(coupon);
    setCoupon("");
  };

  if (isLoading) {
    return <LoadingSpinner fullPage />;
  }

  // Filter out items where the product might have been deleted
  const validItems = cart?.items?.filter((item) => item.product) || [];
  const validCartCount = validItems.length;

  if (!cart || validCartCount === 0) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <FiShoppingCart className="mx-auto text-6xl text-gray-400 mb-6" />
        <h1 className="text-3xl font-bold mb-4">Your Cart is Empty</h1>
        <p className="text-gray-600 mb-8">
          Looks like you haven't added anything to your cart yet.
        </p>
        <Link
          to="/shop"
          className="bg-black text-white rounded-md py-3 px-8 font-semibold text-lg hover:bg-gray-800 transition-colors"
        >
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-center mb-10">Shopping Cart</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Cart Items */}
        <div className="lg:col-span-2">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold">
              Your Items ({validCartCount})
            </h2>
            <button
              onClick={clearCart}
              className="text-sm text-red-500 hover:text-red-700 font-medium"
            >
              Clear Cart
            </button>
          </div>
          <div className="space-y-6">
            {validItems.map((item) => (
              <div
                key={item._id}
                className="flex flex-col md:flex-row items-center gap-6 p-4 border border-gray-200 rounded-lg"
              >
                <img
                  // --- FIX 2 & 3: Combined Image & Crash Fix ---
                  src={`${SERVER_BASE_URL}${
                    item.product.images?.[0]?.url || "/placeholder.jpg"
                  }`}
                  alt={item.product.name}
                  className="w-24 h-24 rounded object-cover"
                />
                <div className="flex-1">
                  <Link
                    to={`/product/${item.product.slug}`}
                    className="text-lg font-semibold hover:underline"
                  >
                    {item.product.name}
                  </Link>
                  {item.variant && (
                    <p className="text-sm text-gray-500">
                      {item.variant.name}: {item.variant.value}
                    </p>
                  )}
                  <p className="text-lg font-semibold text-black mt-1">
                    ${item.product.price.toFixed(2)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <input
                    type="number"
                    // --- FIX 1: Use defaultValue to allow debouncing ---
                    defaultValue={item.quantity}
                    min="1"
                    onChange={(e) =>
                      // Pass the string value to the debounced function
                      handleQuantityChange(item._id, e.target.value)
                    }
                    className="w-16 text-center border-gray-300 rounded focus:ring-black focus:border-black"
                    disabled={isUpdating}
                  />
                  <button
                    onClick={() => removeItem(item._id)}
                    className="text-gray-500 hover:text-red-500"
                    disabled={isUpdating}
                  >
                    <FiTrash2 size={20} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <div className="bg-gray-50 p-6 rounded-lg sticky top-28">
            <h2 className="text-2xl font-semibold mb-6">Order Summary</h2>

            {/* Price Breakdown */}
            <div className="space-y-3">
              <SummaryLine label="Subtotal" amount={subtotal} />
              <SummaryLine label="Shipping" amount={shippingPrice} />
              <SummaryLine label="Taxes" amount={taxPrice} />
              {discount > 0 && (
                <SummaryLine label="Discount" amount={-discount} isDiscount />
              )}
              <div className="border-t border-gray-300 my-2"></div>
              <SummaryLine label="Total" amount={totalPrice} isTotal />
            </div>

            {/* Coupon Code */}
            <form onSubmit={handleCouponSubmit} className="mt-6">
              <label
                htmlFor="coupon"
                className="block text-sm font-medium text-gray-700"
              >
                Coupon Code
              </label>
              <div className="flex mt-1">
                <input
                  type="text"
                  id="coupon"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                  className="flex-1 rounded-l-md border-gray-300 focus:ring-black focus:border-black sm:text-sm"
                  placeholder="GIFT10"
                />
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-r-md hover:bg-gray-400 font-medium"
                >
                  {isUpdating ? (
                    <BiLoaderAlt className="animate-spin" />
                  ) : (
                    "Apply"
                  )}
                </button>
              </div>
            </form>
            {cart.coupon && (
              <div className="flex justify-between items-center mt-2">
                <p className="text-sm text-green-600">
                  Coupon applied: <strong>{cart.coupon.code}</strong>
                </p>
                <button onClick={removeCoupon} className="text-xs text-red-500">
                  (Remove)
                </button>
              </div>
            )}

            <button
              onClick={() => navigate("/checkout")}
              className="w-full bg-black text-white rounded-md py-3 font-semibold mt-8 text-lg hover:bg-gray-800 transition-colors"
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper component for summary lines
const SummaryLine = ({
  label,
  amount,
  isTotal = false,
  isDiscount = false,
}) => (
  <div
    className={`flex justify-between ${
      isTotal ? "text-xl font-bold" : "text-sm"
    } ${isDiscount ? "text-green-600" : "text-gray-700"}`}
  >
    <span className="font-medium">{label}</span>
    <span className={isTotal ? "font-bold" : "font-medium"}>
      {isDiscount ? "-" : ""}${Math.abs(amount).toFixed(2)}
    </span>
  </div>
);

export default Cart;
