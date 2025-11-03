// frontend/src/pages/Checkout.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../contexts/CartContext.jsx";
import { useAuth } from "../contexts/AuthContext.jsx";
import API from "../api/config.js";
import toast, { Toaster } from "react-hot-toast";
import LoadingSpinner from "../components/UI/LoadingSpinner.jsx";

// Helper function to load Razorpay script
const loadRazorpayScript = (src) => {
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => {
      resolve(true);
    };
    script.onerror = () => {
      resolve(false);
    };
    document.body.appendChild(script);
  });
};

// Main Checkout Component
const Checkout = () => {
  const {
    cart,
    cartCount,
    clearCart,
    subtotal,
    taxPrice,
    shippingPrice,
    totalPrice,
  } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [shippingAddress, setShippingAddress] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    address: "",
    address2: "",
    city: "",
    state: "",
    zipCode: "",
    country: "IN", // Default to India for Razorpay
    phone: user?.phone || "",
  });
  const [billingAddress, setBillingAddress] = useState({
    firstName: "",
    lastName: "",
    address: "",
    address2: "",
    city: "",
    state: "",
    zipCode: "",
    country: "IN",
    phone: "",
  });
  const [useSameAsShipping, setUseSameAsShipping] = useState(true);

  // Load Razorpay script on mount
  useEffect(() => {
    const loadScript = async () => {
      const res = await loadRazorpayScript(
        "https://checkout.razorpay.com/v1/checkout.js"
      );
      if (!res) {
        toast.error("Failed to load payment gateway. Please refresh.");
      }
    };
    loadScript();
  }, []);

  // Redirect if cart is empty
  useEffect(() => {
    if (cartCount === 0 && !cart) {
      toast.error("Your cart is empty. Redirecting...");
      navigate("/cart");
    }
  }, [cart, cartCount, navigate]);

  const handleShippingChange = (e) => {
    setShippingAddress({ ...shippingAddress, [e.target.name]: e.target.value });
  };

  const handleBillingChange = (e) => {
    setBillingAddress({ ...billingAddress, [e.target.name]: e.target.value });
  };

  // Main payment handler
  const handlePayment = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    toast.loading("Processing payment...");

    // Check if Razorpay script is loaded
    if (!window.Razorpay) {
      toast.dismiss();
      toast.error("Payment gateway not loaded. Please refresh.");
      setIsLoading(false);
      return;
    }

    try {
      // 1. Create a Razorpay Order from our backend
      const { data } = await API.post("/api/payments/create-razorpay-order");
      const { order: razorpayOrder } = data;

      if (!razorpayOrder) {
        throw new Error("Could not create Razorpay order");
      }

      // 2. Configure Razorpay options
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID, // <-- IMPORTANT: Add this to your .env
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: "Your E-Commerce Store", // Your store name
        description: `Payment for Order ${razorpayOrder.receipt}`,
        order_id: razorpayOrder.id,

        // 3. Handler function on successful payment
        handler: async (response) => {
          toast.loading("Verifying payment...");

          const finalBillingAddress = useSameAsShipping
            ? shippingAddress
            : billingAddress;

          const verificationData = {
            paymentResponse: {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            },
            orderDetails: {
              shippingAddress,
              billingAddress: finalBillingAddress,
              notes: "", // Add any other order details here
              isGift: false,
            },
          };

          try {
            // 4. Verify Payment and Create Final Order on our backend
            const { data: finalOrderData } = await API.post(
              "/api/payments/verify-payment",
              verificationData
            );

            // 5. Success: Clear cart and redirect
            toast.dismiss();
            toast.success("Payment successful! Order placed.");
            clearCart(); // Clear cart from context
            navigate(`/order-confirmation/${finalOrderData.data.order._id}`);
          } catch (verifyError) {
            console.error("Payment verification failed:", verifyError);
            toast.dismiss();
            toast.error(
              verifyError.response?.data?.message ||
                "Payment verified, but order creation failed. Please contact support."
            );
            setIsLoading(false);
          }
        },
        prefill: {
          name: `${shippingAddress.firstName} ${shippingAddress.lastName}`,
          email: user.email,
          contact: shippingAddress.phone,
        },
        notes: {
          address: shippingAddress.address,
        },
        theme: {
          color: "#3399cc",
        },
        modal: {
          ondismiss: () => {
            toast.dismiss();
            toast.error("Payment cancelled.");
            setIsLoading(false);
          },
        },
      };

      // 6. Open the Razorpay Modal
      const rzp = new window.Razorpay(options);
      rzp.open();

      // Handle payment failure (e.g., card declined)
      rzp.on("payment.failed", (response) => {
        toast.dismiss();
        toast.error(`Payment failed: ${response.error.description}`);
        setIsLoading(false);
      });
    } catch (err) {
      console.error("Failed to create Razorpay order:", err);
      toast.dismiss();
      toast.error(
        err.response?.data?.message ||
          "Could not connect to payment gateway. Please try again."
      );
      setIsLoading(false);
    }
  };

  if (!cart || cartCount === 0) {
    return <LoadingSpinner fullPage />;
  }

  // Helper component for address form fields
  const AddressFields = ({ address, onChange, disabled = false }) => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <FormInput
        label="First Name"
        name="firstName"
        value={address.firstName}
        onChange={onChange}
        disabled={disabled}
        required
      />
      <FormInput
        label="Last Name"
        name="lastName"
        value={address.lastName}
        onChange={onChange}
        disabled={disabled}
        required
      />
      <FormInput
        label="Address"
        name="address"
        value={address.address}
        onChange={onChange}
        disabled={disabled}
        className="sm:col-span-2"
        required
      />
      <FormInput
        label="Apartment, suite, etc. (Optional)"
        name="address2"
        value={address.address2}
        onChange={onChange}
        disabled={disabled}
        className="sm:col-span-2"
      />
      <FormInput
        label="City"
        name="city"
        value={address.city}
        onChange={onChange}
        disabled={disabled}
        required
      />
      <FormInput
        label="State / Province"
        name="state"
        value={address.state}
        onChange={onChange}
        disabled={disabled}
        required
      />
      <FormInput
        label="ZIP / Postal Code"
        name="zipCode"
        value={address.zipCode}
        onChange={onChange}
        disabled={disabled}
        required
      />
      <FormInput
        label="Country"
        name="country"
        value={address.country}
        onChange={onChange}
        disabled // Locked to IN for Razorpay
        required
      />
      <FormInput
        label="Phone"
        name="phone"
        type="tel"
        value={address.phone}
        onChange={onChange}
        disabled={disabled}
        className="sm:col-span-2"
        required
      />
    </div>
  );

  return (
    <>
      <Toaster position="top-center" reverseOrder={false} />
      <div className="container mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold text-center mb-10">Checkout</h1>
        <form
          onSubmit={handlePayment}
          className="grid grid-cols-1 lg:grid-cols-5 gap-12"
        >
          {/* Shipping and Billing Forms */}
          <div className="lg:col-span-3">
            <fieldset>
              <legend className="text-2xl font-semibold mb-6">
                Shipping Information
              </legend>
              <AddressFields
                address={shippingAddress}
                onChange={handleShippingChange}
              />
            </fieldset>

            <div className="my-8">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-gray-300 text-black focus:ring-black"
                  checked={useSameAsShipping}
                  onChange={() => setUseSameAsShipping(!useSameAsShipping)}
                />
                <span className="ml-3 text-sm text-gray-700">
                  Billing address is the same as shipping
                </span>
              </label>
            </div>

            {!useSameAsShipping && (
              <fieldset>
                <legend className="text-2xl font-semibold mb-6">
                  Billing Information
                </legend>
                <AddressFields
                  address={billingAddress}
                  onChange={handleBillingChange}
                />
              </fieldset>
            )}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-2">
            <div className="bg-gray-50 p-6 rounded-lg sticky top-28">
              <h2 className="text-2xl font-semibold mb-6">Order Summary</h2>
              <div className="space-y-4">
                {cart.items.map((item) => (
                  <div key={item._id} className="flex items-center space-x-4">
                    <img
                      src={item.product.images[0]?.url || "/placeholder.jpg"}
                      alt={item.product.name}
                      className="w-16 h-16 rounded object-cover"
                    />
                    <div className="flex-1">
                      <h3 className="font-medium">{item.product.name}</h3>
                      <p className="text-sm text-gray-500">
                        Qty: {item.quantity}
                      </p>
                    </div>
                    <p className="font-medium">
                      ${item.product.price.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 mt-6 pt-6 space-y-2">
                <SummaryLine label="Subtotal" amount={subtotal} />
                <SummaryLine label="Shipping" amount={shippingPrice} />
                <SummaryLine label="Taxes" amount={taxPrice} />
                <SummaryLine
                  label="Discount"
                  amount={-cart.discount} // Show discount as negative
                  isDiscount
                />
                <div className="border-t border-gray-300 my-2"></div>
                <SummaryLine label="Total" amount={totalPrice} isTotal />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-black text-white rounded-md py-3 font-semibold mt-8 text-lg hover:bg-gray-800 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isLoading ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  `Pay $${totalPrice.toFixed(2)}`
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
};

// Helper component for form inputs
const FormInput = ({
  label,
  name,
  value,
  onChange,
  disabled,
  required,
  type = "text",
  className = "",
}) => (
  <div className={className}>
    <label htmlFor={name} className="block text-sm font-medium text-gray-700">
      {label}
    </label>
    <input
      type={type}
      id={name}
      name={name}
      value={value}
      onChange={onChange}
      disabled={disabled}
      required={required}
      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-black focus:ring-black sm:text-sm"
    />
  </div>
);

// Helper component for summary lines
const SummaryLine = ({
  label,
  amount,
  isTotal = false,
  isDiscount = false,
}) => {
  if (isDiscount && amount === 0) return null; // Don't show $0.00 discount

  return (
    <div
      className={`flex justify-between ${
        isTotal ? "text-lg font-bold" : "text-sm"
      } ${isDiscount ? "text-green-600" : "text-gray-700"}`}
    >
      <span className="font-medium">{label}</span>
      <span className={isTotal ? "font-bold" : "font-medium"}>
        {isDiscount ? "-" : ""}${Math.abs(amount).toFixed(2)}
      </span>
    </div>
  );
};

export default Checkout;
