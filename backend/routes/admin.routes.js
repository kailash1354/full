import express from "express";
import { body } from "express-validator";
import { protect, authorize } from "../middleware/auth.js";
import {
  asyncHandler,
  validationErrorHandler,
} from "../middleware/errorHandler.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import Category from "../models/Category.js";

// Import category controller functions
import {
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/category.controller.js";

// Import admin controller functions
import {
  // Dashboard
  getDashboardSummary,
  getRecentOrders,
  getTopProducts,
  getCategorySales,
  getSalesOverTime,
  getOrdersByDay,
  getOrdersByHour,
  // Order Management
  getAllOrders,
  updateOrderStatus,
  // User Management
  getAllUsers,
  getUserByIdAdmin,
  updateUserAdmin,
  deleteUserAdmin,
  getUserOrdersAdmin,
  adminResetPassword, // <-- NEW
  adminResendVerification, // <-- NEW
} from "../controllers/admin.controller.js";

const router = express.Router();

// Apply admin authorization to all routes in this file
router.use(protect, authorize("admin"));

// ===================================
// DASHBOARD STATS ROUTES (from your file)
// ===================================
router.get("/stats/summary", getDashboardSummary);
router.get("/stats/recent-orders", getRecentOrders);
router.get("/stats/top-products", getTopProducts);
router.get("/stats/category-sales", getCategorySales);
router.get("/stats/sales-over-time", getSalesOverTime);
router.get("/stats/orders-by-day", getOrdersByDay);
router.get("/stats/orders-by-hour", getOrdersByHour);

// ===================================
// ORDER MANAGEMENT ROUTES (new)
// ===================================
router.get("/orders", getAllOrders);
router.put("/orders/:id/status", updateOrderStatus);

// ===================================
// USER MANAGEMENT ROUTES (new & updated)
// ===================================
router.get("/users", getAllUsers);
router
  .route("/users/:id")
  .get(getUserByIdAdmin)
  .put(updateUserAdmin)
  .delete(deleteUserAdmin);
router.get("/users/:id/orders", getUserOrdersAdmin);

// New routes for password reset and verification
router.post("/users/:id/force-reset-password", adminResetPassword);
router.post("/users/:id/resend-verification", adminResendVerification);

// ===================================
// ADMIN PRODUCT ROUTE (from your file)
// ===================================
router.get(
  "/products",
  asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const sort = req.query.sort || "-createdAt";
    const search = req.query.search || "";
    const query = {};
    if (search) query.$text = { $search: search };
    if (req.query.status) query.status = req.query.status;
    if (req.query.availability === "inStock")
      query["inventory.quantity"] = { $gt: 0 };
    else if (req.query.availability === "outOfStock")
      query["inventory.quantity"] = { $lte: 0 };

    const products = await Product.find(query)
      .select("name slug price images category inventory status")
      .populate("category", "name slug")
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);
    const total = await Product.countDocuments(query);
    res.status(200).json({
      success: true,
      data: {
        products,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  })
);

// ===================================
// CATEGORY MANAGEMENT ROUTES (from your file)
// ===================================
const categoryValidation = [
  body("name")
    .trim()
    .isLength({ min: 1 })
    .withMessage("Category name is required"),
  validationErrorHandler,
];
router
  .route("/categories")
  .get(getAdminCategories)
  .post(categoryValidation, createCategory);
router
  .route("/categories/:id")
  .put(categoryValidation, updateCategory)
  .delete(deleteCategory);

// ===================================
// EXISTING ADMIN ANALYTICS & OTHER ROUTES (from your file)
// ===================================
// (All your other routes are preserved below)
router.get(
  "/analytics/users",
  asyncHandler(async (req, res) => {
    const dateRange = req.query.dateRange || "30";
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(dateRange));
    const userRegistrations = await User.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
            day: { $dayOfMonth: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } },
    ]);
    const userRoles = await User.aggregate([
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]);
    const verificationStats = await User.aggregate([
      { $group: { _id: "$isVerified", count: { $sum: 1 } } },
    ]);
    res
      .status(200)
      .json({
        success: true,
        data: { userRegistrations, userRoles, verificationStats },
      });
  })
);

router.get(
  "/analytics/products",
  asyncHandler(async (req, res) => {
    const topProducts = await Product.aggregate([
      { $match: { status: "active" } },
      { $sort: { "meta.sales": -1 } },
      { $limit: 10 },
      {
        $project: {
          name: 1,
          price: 1,
          "meta.sales": 1,
          "meta.views": 1,
          "ratings.average": 1,
        },
      },
    ]);
    const productStatus = await Product.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    const categoryDistribution = await Product.aggregate([
      { $match: { status: "active" } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
      {
        $lookup: {
          from: "categories",
          localField: "_id",
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: "$category" },
      { $project: { category: "$category.name", count: 1 } },
    ]);
    res
      .status(200)
      .json({
        success: true,
        data: { topProducts, productStatus, categoryDistribution },
      });
  })
);

router.get(
  "/analytics/revenue",
  asyncHandler(async (req, res) => {
    const dateRange = req.query.dateRange || "30";
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(dateRange));
    const revenueOverTime = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
          status: { $nin: ["cancelled"] },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
            day: { $dayOfMonth: "$createdAt" },
          },
          revenue: { $sum: "$total" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } },
    ]);
    const revenueByPaymentMethod = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
          status: { $nin: ["cancelled"] },
        },
      },
      {
        $group: {
          _id: "$paymentInfo.method",
          revenue: { $sum: "$total" },
          orders: { $sum: 1 },
        },
      },
    ]);
    const averageOrderValue = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
          status: { $nin: ["cancelled"] },
        },
      },
      { $group: { _id: null, average: { $avg: "$total" } } },
    ]);
    res
      .status(200)
      .json({
        success: true,
        data: {
          revenueOverTime,
          revenueByPaymentMethod,
          averageOrderValue: averageOrderValue[0]?.average || 0,
        },
      });
  })
);

router.get(
  "/system/health",
  asyncHandler(async (req, res) => {
    const health = {
      status: "healthy",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      database: {
        status:
          mongoose.connection.readyState === 1 ? "connected" : "disconnected",
        host: mongoose.connection.host,
      },
      environment: process.env.NODE_ENV || "development",
    };
    res.status(200).json({ success: true, data: { health } });
  })
);

router.post(
  "/bulk",
  asyncHandler(async (req, res) => {
    const { operation, target, data } = req.body;
    if (!operation || !target || !data)
      return res
        .status(400)
        .json({
          success: false,
          message: "Operation, target, and data are required",
        });
    let result;
    switch (operation) {
      case "updateStatus":
        if (target === "products")
          result = await Product.updateMany(
            { _id: { $in: data.ids } },
            { status: data.status }
          );
        else if (target === "orders")
          result = await Order.updateMany(
            { _id: { $in: data.ids } },
            { status: data.status }
          );
        break;
      case "delete":
        if (target === "products")
          result = await Product.deleteMany({ _id: { $in: data.ids } });
        else if (target === "users")
          result = await User.deleteMany({ _id: { $in: data.ids } });
        break;
      case "updatePrices":
        if (target === "products") {
          const bulkOps = data.updates.map((update) => ({
            updateOne: {
              filter: { _id: update.id },
              update: { price: update.price },
            },
          }));
          result = await Product.bulkWrite(bulkOps);
        }
        break;
      default:
        return res
          .status(400)
          .json({ success: false, message: "Invalid operation" });
    }
    res
      .status(200)
      .json({
        success: true,
        message: "Bulk operation completed successfully",
        data: { result },
      });
  })
);

router.get(
  "/export/:type",
  asyncHandler(async (req, res) => {
    const { type } = req.params;
    const format = req.query.format || "json";
    let data, filename;
    switch (type) {
      case "users":
        data = await User.find().select("-password");
        filename = "users_export";
        break;
      case "products":
        data = await Product.find().populate("category", "name");
        filename = "products_export";
        break;
      case "orders":
        data = await Order.find()
          .populate("user", "firstName lastName email")
          .populate("items.product", "name");
        filename = "orders_export";
        break;
      default:
        return res
          .status(400)
          .json({ success: false, message: "Invalid export type" });
    }
    if (format === "csv") {
      const { Parser } = await import("json2csv"); // Use dynamic import for ES module
      const parser = new Parser();
      const csv = parser.parse(data);
      res.header("Content-Type", "text/csv");
      res.attachment(`${filename}.csv`);
      res.send(csv);
    } else {
      res.status(200).json({ success: true, data: { [type]: data } });
    }
  })
);

router.put(
  "/settings",
  asyncHandler(async (req, res) => {
    const settings = req.body;
    const siteSettings = {
      siteName: settings.siteName || "Luxe Heritage",
      siteDescription: settings.siteDescription || "Premium Luxury Fashion",
      maintenanceMode: settings.maintenanceMode || false,
      allowRegistrations: settings.allowRegistrations !== false,
      defaultShippingCost: settings.defaultShippingCost || 5.99,
      taxRate: settings.taxRate || 0.08,
      currency: settings.currency || "USD",
      contactEmail: settings.contactEmail || "support@luxeheritage.com",
      contactPhone: settings.contactPhone || "+1 (555) 123-4567",
      socialMedia: settings.socialMedia || {},
      updatedAt: new Date(),
    };
    res
      .status(200)
      .json({
        success: true,
        message: "Settings updated successfully",
        data: { settings: siteSettings },
      });
  })
);

export default router;
