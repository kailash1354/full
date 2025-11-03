// backend/controllers/payment.controller.js
import { asyncHandler } from "../middleware/errorHandler.js";
import Cart from "../models/Cart.js";
import Razorpay from "razorpay";
import crypto from "crypto";
import { createOrder as createFinalOrder } from "./order.controller.js"; // Import the order creation logic

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Helper function to calculate cart total
// UPDATED to match order.controller.js logic (tax, shipping, coupons)
const calculateOrderAmount = async (userId) => {
  // We need to populate product for price/variants and coupon for discounts
  const cart = await Cart.findOne({ user: userId })
    .populate({
      path: "items.product",
      select: "name price variants", // Select fields needed for price calculation
    })
    .populate("coupon"); // Populate coupon details

  if (!cart || cart.items.length === 0) {
    return {
      total: 0,
      subtotal: 0,
      taxPrice: 0,
      shippingPrice: 0,
      discount: 0,
      totalInPaise: 0,
    };
  }

  // Create order items to correctly calculate subtotal
  // This logic is copied from order.controller.js
  const orderItems = cart.items.map((item) => {
    if (!item.product) {
      return { totalPrice: 0 };
    }
    const itemTotalPrice =
      (item.product.price + (item.variant?.priceAdjustment || 0)) *
      item.quantity;
    return { totalPrice: itemTotalPrice };
  });

  // Calculate totals (from order.controller.js)
  const subtotal = orderItems.reduce(
    (total, item) => total + item.totalPrice,
    0
  );

  // Calculate tax (from order.controller.js)
  const taxPrice = subtotal * 0.08;

  // Calculate shipping cost (from order.controller.js)
  const shippingRates = {
    standard: 5.99,
    express: 12.99,
    overnight: 24.99,
  };
  // Use cart.shippingMethod if available, otherwise default
  const shippingPrice =
    shippingRates[cart.shippingMethod] || shippingRates.standard;

  // Apply coupon discount if exists (from order.controller.js)
  let discount = 0;
  if (cart.coupon) {
    if (cart.coupon.type === "percentage") {
      discount = (subtotal * cart.coupon.discount) / 100;
    } else {
      discount = cart.coupon.discount;
    }
  }

  const total = subtotal + taxPrice + shippingPrice - discount;

  // Razorpay expects the amount in the smallest currency unit (e.g., paise for INR)
  return {
    totalInPaise: Math.round(total * 100),
    subtotal,
    taxPrice,
    shippingPrice,
    discount, // Pass discount back
    total,
  };
};

/**
 * @desc    Create a Razorpay Order
 * @route   POST /api/payments/create-razorpay-order
 * @access  Private
 */
export const createRazorpayOrder = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  // 1. Calculate the total amount from the user's cart
  const { totalInPaise, total } = await calculateOrderAmount(userId);

  if (totalInPaise <= 0) {
    return res.status(400).json({
      success: false,
      message: "Cannot create payment for an empty or free cart",
    });
  }

  // 2. Create a Razorpay order
  const options = {
    amount: totalInPaise, // amount in the smallest currency unit
    currency: "INR",
    receipt: `receipt_order_${new Date().getTime()}`, // Unique receipt ID
    notes: {
      userId: userId.toString(),
      totalAmount: total,
    },
  };

  try {
    const razorpayOrder = await razorpay.orders.create(options);
    res.status(200).json({
      success: true,
      order: razorpayOrder,
    });
  } catch (error) {
    console.error("Razorpay order creation failed:", error);
    res
      .status(500)
      .json({ success: false, message: "Could not create payment order" });
  }
});

/**
 * @desc    Verify Razorpay Payment and Create Final Order
 * @route   POST /api/payments/verify-payment
 * @access  Private
 */
export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
    req.body.paymentResponse;

  const {
    shippingAddress,
    billingAddress,
    notes,
    isGift,
    giftMessage,
    giftWrap,
  } = req.body.orderDetails;

  const userId = req.user.id;

  // 1. Verify the signature
  const body = razorpay_order_id + "|" + razorpay_payment_id;
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(body.toString())
    .digest("hex");

  const isSignatureValid = expectedSignature === razorpay_signature;

  if (!isSignatureValid) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid payment signature" });
  }

  // 2. Signature is valid. Now, create the final order in our database.
  // We re-calculate the amount to be 100% sure
  const { subtotal, taxPrice, shippingPrice, discount, total } =
    await calculateOrderAmount(userId); // Added discount

  // 3. Get cart for order items
  // FIX: Must populate product to build orderItems payload
  const cart = await Cart.findOne({ user: req.user.id }).populate({
    path: "items.product",
    select: "name price", // Fields needed by order.controller
  });

  if (!cart || cart.items.length === 0) {
    return res.status(400).json({ success: false, message: "Cart is empty" });
  }

  // 4. Construct the order payload
  const orderPayload = {
    user: userId,
    // NOTE: order.controller.js re-fetches the cart and re-builds
    // orderItems. This is just for completeness, but it is ignored.
    orderItems: cart.items.map((item) => ({
      product: item.product._id,
      name: item.product.name,
      quantity: item.quantity,
      price: item.product.price,
      variant: item.variant,
    })),
    shippingAddress,
    billingAddress: billingAddress || shippingAddress, // Default billing to shipping

    // UPDATED paymentInfo to match new Order.js model
    paymentInfo: {
      provider: "razorpay",
      method: "online", // Generic 'online'
      status: "succeeded",
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
      paidAt: new Date(), // Set paidAt timestamp
    },

    // Pass pricing info
    // NOTE: order.controller.js ignores these and recalculates
    subtotal,
    taxPrice,
    shippingPrice,
    discount, // Added discount
    totalPrice: total,

    // Other details
    shippingMethod: cart.shippingMethod || "standard", // Get from cart
    notes,
    isGift,
    giftMessage,
    giftWrap,
  };

  // 5. Call the imported createOrder function
  try {
    // We pass req, res to the createOrder function so it can handle
    // stock reduction, cart clearing, and sending the final response.
    // We modify the req.body to contain our verified order payload.
    req.body = orderPayload;

    // createFinalOrder will now run, clear the cart, and send the final 201 response
    await createFinalOrder(req, res);
  } catch (error) {
    console.error("Failed to create final order after payment:", error);
    // If order creation fails *after* payment, this is a critical error
    // We should NOT clear the cart.
    // Send email to admin, inform user.
    res.status(500).json({
      success: false,
      message:
        "Payment successful, but failed to create order. Please contact support.",
    });
  }
});
