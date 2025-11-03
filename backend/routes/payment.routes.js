// backend/routes/payment.routes.js
import express from "express";
import { protect } from "../middleware/auth.js";
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
} from "../controllers/payment.controller.js";

const router = express.Router();

// @desc    Create a Razorpay Order
// @route   POST /api/payments/create-razorpay-order
// @access  Private
router.post("/create-razorpay-order", protect, createRazorpayOrder);

// @desc    Verify Razorpay Payment and Create Final Order
// @route   POST /api/payments/verify-payment
// @access  Private
router.post("/verify-payment", protect, verifyRazorpayPayment);

export default router;
