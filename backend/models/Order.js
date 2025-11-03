// backend/models/Order.js
import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  image: String,
  price: {
    type: Number,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  variant: {
    name: String,
    value: String,
    priceAdjustment: {
      type: Number,
      default: 0,
    },
  },
  totalPrice: {
    type: Number,
    required: true,
  },
});

const shippingAddressSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  company: String,
  address: { type: String, required: true },
  address2: String,
  city: { type: String, required: true },
  state: { type: String, required: true },
  zipCode: { type: String, required: true },
  country: { type: String, required: true },
  phone: String,
});

// UPDATED paymentInfoSchema
const paymentInfoSchema = new mongoose.Schema({
  provider: {
    type: String,
    enum: ["razorpay", "stripe", "paypal", "cod"],
    required: true,
    default: "razorpay",
  },
  method: {
    type: String,
    enum: ["card", "upi", "wallet", "netbanking", "cod", "online", "unknown"],
    default: "unknown",
  },
  status: {
    type: String,
    enum: [
      "pending",
      "processing",
      "succeeded",
      "failed",
      "refunded",
      "partially_refunded",
    ], // Changed 'completed' to 'succeeded'
    default: "pending",
  },
  paymentId: String, // Was transactionId
  orderId: String, // New field for provider's order ID
  paidAt: Date,
  refundedAt: Date,
  refundAmount: Number,
  lastFour: String, // Keep for card payments
  brand: String, // Keep for card payments
});

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    orderNumber: {
      type: String,
      unique: true,
      required: true,
    },
    items: [orderItemSchema],
    shippingAddress: shippingAddressSchema,
    billingAddress: shippingAddressSchema,
    paymentInfo: paymentInfoSchema, // Uses updated schema

    // Price breakdown
    subtotal: {
      type: Number,
      required: true,
      default: 0,
    },
    tax: {
      type: Number,
      default: 0,
    },
    shippingCost: {
      type: Number,
      default: 0,
    },
    discount: {
      type: Number,
      default: 0,
    },
    total: {
      type: Number,
      required: true,
      default: 0,
    },

    // Order status
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "returned",
      ],
      default: "pending",
    },

    // Shipping
    shippingMethod: {
      type: String,
      enum: ["standard", "express", "overnight"],
      default: "standard",
    },
    trackingNumber: String,
    estimatedDelivery: Date,
    deliveredAt: Date,

    // Order notes
    notes: String,
    customerNotes: String,

    // Timestamps
    confirmedAt: Date,
    processingAt: Date,
    shippedAt: Date,
    cancelledAt: Date,
    returnedAt: Date,

    // Metadata
    ipAddress: String,
    userAgent: String,

    // Gift options
    isGift: {
      type: Boolean,
      default: false,
    },
    giftMessage: String,
    giftWrap: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Generate order number before saving
orderSchema.pre("save", function (next) {
  if (this.isNew) {
    // Generate a more robust order number
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    this.orderNumber = `ORD-${Date.now()}-${randomSuffix}`;
  }

  // Set estimated delivery date
  if (this.isNew || this.isModified("shippingMethod")) {
    const shippingDays = {
      standard: 5,
      express: 2,
      overnight: 1,
    };
    const days = shippingDays[this.shippingMethod] || 5;
    const estimatedDate = new Date();
    estimatedDate.setDate(estimatedDate.getDate() + days);
    this.estimatedDelivery = estimatedDate;
  }

  next();
});

// Calculate totals
orderSchema.methods.calculateTotals = function () {
  this.subtotal = this.items.reduce(
    (total, item) => total + item.totalPrice,
    0
  );
  this.total = this.subtotal + this.tax + this.shippingCost - this.discount;
};

// Virtual for order age
orderSchema.virtual("age").get(function () {
  return Date.now() - this.createdAt.getTime();
});

// Method to update status with timestamp
orderSchema.methods.updateStatus = function (newStatus) {
  this.status = newStatus;

  const statusTimestamps = {
    confirmed: "confirmedAt",
    processing: "processingAt",
    shipped: "shippedAt",
    delivered: "deliveredAt",
    cancelled: "cancelledAt",
    returned: "returnedAt",
  };

  if (statusTimestamps[newStatus] && !this[statusTimestamps[newStatus]]) {
    this[statusTimestamps[newStatus]] = new Date();
  }

  // Set deliveredAt specifically
  if (newStatus === "delivered") {
    this.deliveredAt = new Date();
  }

  return this.save();
};

// Method to check if order can be cancelled
orderSchema.methods.canBeCancelled = function () {
  const cancellableStatuses = ["pending", "confirmed"];
  return cancellableStatuses.includes(this.status);
};

// Method to check if order can be returned
orderSchema.methods.canBeReturned = function () {
  if (this.status !== "delivered" || !this.deliveredAt) return false;

  const daysSinceDelivery = Math.floor(
    (Date.now() - this.deliveredAt.getTime()) / (1000 * 60 * 60 * 24)
  );
  return daysSinceDelivery <= 30; // 30-day return policy
};

// Index for performance
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ createdAt: -1 });

export default mongoose.model("Order", orderSchema);
