// backend/controllers/admin.controller.js

import { asyncHandler } from "../middleware/errorHandler.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import mongoose from "mongoose";
import crypto from "crypto";
import { sendEmail } from "../utils/email.js";

// --- HELPER ---
const getStartDate = (range) => {
  const startDate = new Date();
  if (range === "7d") {
    startDate.setDate(startDate.getDate() - 7);
  } else if (range === "30d") {
    startDate.setDate(startDate.getDate() - 30);
  } else if (range === "90d") {
    startDate.setDate(startDate.getDate() - 90);
  } else if (range === "1y") {
    startDate.setFullYear(startDate.getFullYear() - 1);
  } else {
    startDate.setDate(startDate.getDate() - 30);
  }
  startDate.setHours(0, 0, 0, 0);
  return startDate;
};

// --- DASHBOARD STATS ---

// @desc    Get dashboard summary statistics
// @route   GET /api/admin/stats/summary
// @access  Private/Admin
export const getDashboardSummary = asyncHandler(async (req, res) => {
  const { range = "30d" } = req.query;
  const startDate = getStartDate(range);

  const totalRevenuePromise = Order.aggregate([
    {
      $match: {
        status: { $nin: ["cancelled", "pending"] },
        createdAt: { $gte: startDate },
      },
    },
    { $group: { _id: null, total: { $sum: "$total" } } },
  ]);
  const totalOrdersPromise = Order.countDocuments({
    status: { $nin: ["cancelled", "pending"] },
    createdAt: { $gte: startDate },
  });
  const totalCustomersPromise = User.countDocuments({ role: "user" });
  const newCustomersPromise = User.countDocuments({
    role: "user",
    createdAt: { $gte: startDate },
  });

  const [revenueResult, totalOrders, totalCustomers, newCustomers] =
    await Promise.all([
      totalRevenuePromise,
      totalOrdersPromise,
      totalCustomersPromise,
      newCustomersPromise,
    ]);

  const totalRevenue = revenueResult[0]?.total || 0;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  res.status(200).json({
    success: true,
    data: {
      totalRevenue,
      totalOrders,
      totalCustomers,
      avgOrderValue,
      newCustomers,
    },
  });
});

// @desc    Get recent orders
// @route   GET /api/admin/stats/recent-orders
// @access  Private/Admin
export const getRecentOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find()
    .sort({ createdAt: -1 })
    .limit(5)
    .populate("user", "firstName lastName email avatar");
  res.status(200).json({ success: true, data: { orders } });
});

// @desc    Get top selling products
// @route   GET /api/admin/stats/top-products
// @access  Private/Admin
export const getTopProducts = asyncHandler(async (req, res) => {
  const { range = "30d" } = req.query;
  const startDate = getStartDate(range);

  const topProducts = await Order.aggregate([
    {
      $match: {
        status: { $nin: ["cancelled", "pending"] },
        createdAt: { $gte: startDate },
      },
    },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.product",
        name: { $first: "$items.name" },
        image: { $first: "$items.image" },
        totalSold: { $sum: "$items.quantity" },
        totalRevenue: { $sum: "$items.totalPrice" },
      },
    },
    { $sort: { totalSold: -1 } },
    { $limit: 5 },
    {
      $lookup: {
        from: "products",
        localField: "_id",
        foreignField: "_id",
        as: "productDetails",
      },
    },
    { $unwind: "$productDetails" },
    {
      $project: {
        name: 1,
        image: 1,
        totalSold: 1,
        totalRevenue: 1,
        slug: "$productDetails.slug",
      },
    },
  ]);
  res.status(200).json({ success: true, data: { products: topProducts } });
});

// @desc    Get sales by category
// @route   GET /api/admin/stats/category-sales
// @access  Private/Admin
export const getCategorySales = asyncHandler(async (req, res) => {
  const { range = "30d" } = req.query;
  const startDate = getStartDate(range);

  const categorySales = await Order.aggregate([
    {
      $match: {
        status: { $nin: ["cancelled", "pending"] },
        createdAt: { $gte: startDate },
      },
    },
    { $unwind: "$items" },
    {
      $lookup: {
        from: "products",
        localField: "items.product",
        foreignField: "_id",
        as: "productDetails",
      },
    },
    { $unwind: "$productDetails" },
    {
      $lookup: {
        from: "categories",
        localField: "productDetails.category",
        foreignField: "_id",
        as: "categoryDetails",
      },
    },
    { $unwind: "$categoryDetails" },
    {
      $group: {
        _id: "$categoryDetails._id",
        name: { $first: "$categoryDetails.name" },
        count: { $sum: "$items.quantity" },
      },
    },
    { $sort: { count: -1 } },
  ]);
  res.status(200).json({ success: true, data: { categories: categorySales } });
});

// @desc    Get sales over time (for line chart)
// @route   GET /api/admin/stats/sales-over-time
// @access  Private/Admin
export const getSalesOverTime = asyncHandler(async (req, res) => {
  const { range = "30d" } = req.query;
  const startDate = getStartDate(range);
  const format = range === "1y" ? "%Y-%m" : "%Y-%m-%d";

  const salesData = await Order.aggregate([
    {
      $match: {
        status: { $nin: ["cancelled", "pending"] },
        createdAt: { $gte: startDate },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: format, date: "$createdAt" } },
        revenue: { $sum: "$total" },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const formattedData = salesData.map((item) => ({
    date: item._id,
    Revenue: item.revenue,
    Orders: item.orders,
  }));
  res.status(200).json({ success: true, data: { sales: formattedData } });
});

// @desc    Get orders by day of week (for bar chart)
// @route   GET /api/admin/stats/orders-by-day
// @access  Private/Admin
export const getOrdersByDay = asyncHandler(async (req, res) => {
  const { range = "30d" } = req.query;
  const startDate = getStartDate(range);

  const ordersByDay = await Order.aggregate([
    {
      $match: {
        status: { $nin: ["cancelled", "pending"] },
        createdAt: { $gte: startDate },
      },
    },
    { $group: { _id: { $dayOfWeek: "$createdAt" }, orders: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const formattedData = days.map((day, index) => {
    const dbDay = ordersByDay.find((d) => d._id === index + 1);
    return { name: day, Orders: dbDay ? dbDay.orders : 0 };
  });
  res.status(200).json({ success: true, data: { dailyOrders: formattedData } });
});

// @desc    Get orders by hour (for peak time grid)
// @route   GET /api/admin/stats/orders-by-hour
// @access  Private/Admin
export const getOrdersByHour = asyncHandler(async (req, res) => {
  const { range = "30d" } = req.query;
  const startDate = getStartDate(range);

  const ordersByHour = await Order.aggregate([
    {
      $match: {
        status: { $nin: ["cancelled", "pending"] },
        createdAt: { $gte: startDate },
      },
    },
    { $group: { _id: { $hour: "$createdAt" }, orders: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  const formattedData = Array.from({ length: 24 }, (_, i) => {
    const hourData = ordersByHour.find((h) => h._id === i);
    return { hour: i, orders: hourData ? hourData.orders : 0 };
  });
  res
    .status(200)
    .json({ success: true, data: { hourlyOrders: formattedData } });
});

// --- ORDER MANAGEMENT ---

// @desc    Get all orders (paginated)
// @route   GET /api/admin/orders
// @access  Private/Admin
export const getAllOrders = asyncHandler(async (req, res) => {
  const pageSize = Number(req.query.limit) || 10;
  const page = Number(req.query.page) || 1;

  const count = await Order.countDocuments();
  const orders = await Order.find()
    .populate("user", "id firstName lastName email")
    .sort({ createdAt: -1 })
    .limit(pageSize)
    .skip(pageSize * (page - 1));

  res.status(200).json({
    success: true,
    data: {
      orders,
      currentPage: page,
      totalPages: Math.ceil(count / pageSize),
    },
  });
});

// @desc    Update order status
// @route   PUT /api/admin/orders/:id/status
// @access  Private/Admin
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  order.status = status;
  const updatedOrder = await order.save();
  res.status(200).json({ success: true, data: updatedOrder });
});

// --- USER MANAGEMENT FUNCTIONS ---

// @desc    Get all users (paginated)
// @route   GET /api/admin/users
// @access  Private/Admin
export const getAllUsers = asyncHandler(async (req, res) => {
  const pageSize = Number(req.query.limit) || 10;
  const page = Number(req.query.page) || 1;
  const { search, role, status } = req.query;

  let query = {};

  if (search) {
    const searchRegex = new RegExp(search, "i");
    query.$or = [
      { firstName: searchRegex },
      { lastName: searchRegex },
      { email: searchRegex },
    ];
  }

  if (role) {
    query.role = role;
  }

  // Use 'isActive' field for status
  if (status === "active") {
    query.isActive = true;
  } else if (status === "inactive") {
    query.isActive = false;
  }

  const count = await User.countDocuments(query);
  const users = await User.find(query)
    // Select fields to send back. Exclude all sensitive ones.
    .select("firstName lastName email avatar role isActive createdAt lastLogin")
    .sort({ createdAt: -1 })
    .limit(pageSize)
    .skip(pageSize * (page - 1));

  res.status(200).json({
    success: true,
    data: {
      users,
      currentPage: page,
      totalPages: Math.ceil(count / pageSize),
    },
  });
});

// @desc    Get single user details by ID
// @route   GET /api/admin/users/:id
// @access  Private/Admin
export const getUserByIdAdmin = asyncHandler(async (req, res) => {
  // Select all fields *except* sensitive ones
  const user = await User.findById(req.params.id).select(
    "-password -refreshToken -verificationToken -resetPasswordToken"
  );

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // Get user stats
  const stats = await Order.aggregate([
    { $match: { user: user._id } },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalSpent: { $sum: "$total" },
      },
    },
  ]);

  res.status(200).json({
    success: true,
    data: {
      user,
      stats: {
        totalOrders: stats[0]?.totalOrders || 0,
        totalSpent: stats[0]?.totalSpent || 0,
      },
    },
  });
});

// @desc    Update user details (role, status, info)
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
export const updateUserAdmin = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // Whitelist fields that admin can update
  const { firstName, lastName, email, role, isActive, preferences } = req.body;

  user.firstName = firstName ?? user.firstName;
  user.lastName = lastName ?? user.lastName;
  user.email = email ?? user.email;

  // Prevent admin from demoting themselves
  if (req.user.id === user.id && role && role !== "admin") {
    res.status(400);
    throw new Error("You cannot remove your own admin role.");
  }
  user.role = role ?? user.role;

  // Prevent admin from blocking themselves
  if (req.user.id === user.id && isActive === false) {
    res.status(400);
    throw new Error("You cannot block your own account.");
  }
  user.isActive = isActive ?? user.isActive;

  // Allow updating preferences
  if (preferences) {
    user.preferences = { ...user.preferences, ...preferences };
  }

  const updatedUser = await user.save();

  // Send back non-sensitive data
  const responseUser = await User.findById(updatedUser._id).select(
    "-password -refreshToken -verificationToken -resetPasswordToken"
  );

  res.status(200).json({
    success: true,
    data: responseUser,
  });
});

// @desc    Delete a user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
export const deleteUserAdmin = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // Prevent admin from deleting themselves
  if (user._id.equals(req.user.id)) {
    res.status(400);
    throw new Error("Admin cannot delete their own account.");
  }

  await user.deleteOne();

  res.status(200).json({ success: true, data: { message: "User deleted" } });
});

// @desc    Get a user's order history
// @route   GET /api/admin/users/:id/orders
// @access  Private/Admin
export const getUserOrdersAdmin = asyncHandler(async (req, res) => {
  const pageSize = Number(req.query.limit) || 5;
  const page = Number(req.query.page) || 1;

  const count = await Order.countDocuments({ user: req.params.id });
  const orders = await Order.find({ user: req.params.id })
    .sort({ createdAt: -1 })
    .limit(pageSize)
    .skip(pageSize * (page - 1));

  res.status(200).json({
    success: true,
    data: {
      orders,
      currentPage: page,
      totalPages: Math.ceil(count / pageSize),
    },
  });
});

// @desc    Admin forces password reset for a user
// @route   POST /api/admin/users/:id/force-reset-password
// @access  Private/Admin
export const adminResetPassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // Create reset token (using logic from your auth.controller)
  const resetToken = crypto.randomBytes(20).toString("hex");
  user.resetPasswordToken = crypto
    .createHash("sha26")
    .update(resetToken)
    .digest("hex");
  user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes

  await user.save({ validateBeforeSave: false });

  // Send email to user
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  const message = `
      <h1>Password Reset Initiated</h1>
      <p>An administrator has initiated a password reset for your account.</p>
      <p>Please click this link to reset your password:</p>
      <a href="${resetUrl}" clicktracking="off">${resetUrl}</a>
      <p>This link will expire in 10 minutes.</p>
    `;

  try {
    await sendEmail({
      to: user.email,
      subject: "Password Reset Initiated by Admin",
      html: message,
    });
    res.status(200).json({
      success: true,
      data: { message: "Password reset email sent to user." },
    });
  } catch (err) {
    console.error(err);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save({ validateBeforeSave: false });
    res.status(500);
    throw new Error("Email could not be sent");
  }
});

// @desc    Admin resends verification email to a user
// @route   POST /api/admin/users/:id/resend-verification
// @access  Private/Admin
export const adminResendVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (user.isVerified) {
    res.status(400);
    throw new Error("User is already verified");
  }

  // Create verification token (using logic from your auth.controller)
  const verificationToken = crypto.randomBytes(20).toString("hex");
  user.verificationToken = crypto
    .createHash("sha256")
    .update(verificationToken)
    .digest("hex");

  await user.save({ validateBeforeSave: false });

  // Send email to user
  const verifyUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;
  const message = `
      <h1>Verify Your Email Address</h1>
      <p>An administrator has re-sent your verification email.</p>
      <p>Please click this link to verify your account:</p>
      <a href="${verifyUrl}" clicktracking="off">${verifyUrl}</a>
    `;

  try {
    await sendEmail({
      to: user.email,
      subject: "Account Verification (Re-sent by Admin)",
      html: message,
    });
    res.status(200).json({
      success: true,
      data: { message: "Verification email sent to user." },
    });
  } catch (err) {
    console.error(err);
    user.verificationToken = undefined;
    await user.save({ validateBeforeSave: false });
    res.status(500);
    throw new Error("Email could not be sent");
  }
});
