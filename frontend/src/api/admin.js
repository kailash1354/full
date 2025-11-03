import API from "./config";

// --- Helper Functions ---

// Helper to handle successful API responses
// Assumes backend returns { success: true, data: ... }
const handleResponse = (response) => {
  if (response.data && response.data.success) {
    return response.data.data;
  }
  // Handle cases where response might not follow the { success, data } pattern
  // but is still a 2xx response
  if (response.data) {
    return response.data;
  }
  throw new Error(response.data?.message || "API request failed");
};

// Helper to handle API errors
const handleError = (error) => {
  console.error("API call error:", error);
  const message =
    error.response?.data?.message ||
    error.message ||
    "An unknown error occurred";
  throw new Error(message);
};

// --- Dashboard Statistics API ---

/**
 * Fetches the summary stats for the dashboard stat cards.
 * @param {string} range - e.g., '7d', '30d', '90d', '1y'
 */
export const fetchDashboardSummary = (range = "30d") => {
  return API.get(`/admin/stats/summary?range=${range}`)
    .then(handleResponse)
    .catch(handleError);
};

/**
 * Fetches the 5 most recent orders.
 */
export const fetchRecentOrders = () => {
  return API.get("/admin/stats/recent-orders")
    .then(handleResponse)
    .catch(handleError);
};

/**
 * Fetches the top 5 selling products.
 * @param {string} range - e.g., '7d', '30d', '90d', '1y'
 */
export const fetchTopProducts = (range = "30d") => {
  return API.get(`/admin/stats/top-products?range=${range}`)
    .then(handleResponse)
    .catch(handleError);
};

/**
 * Fetches sales data grouped by category.
 * @param {string} range - e.g., '7d', '30d', '90d', '1y'
 */
export const fetchCategorySales = (range = "30d") => {
  return API.get(`/admin/stats/category-sales?range=${range}`)
    .then(handleResponse)
    .catch(handleError);
};

/**
 * Fetches sales data over time for the line chart.
 * @param {string} range - e.g., '7d', '30d', '90d', '1y'
 */
export const fetchSalesOverTime = (range = "30d") => {
  return API.get(`/admin/stats/sales-over-time?range=${range}`)
    .then(handleResponse)
    .catch(handleError);
};

/**
 * Fetches order counts by day of the week.
 * @param {string} range - e.g., '7d', '30d', '90d', '1y'
 */
export const fetchOrdersByDay = (range = "30d") => {
  return API.get(`/admin/stats/orders-by-day?range=${range}`)
    .then(handleResponse)
    .catch(handleError);
};

/**
 * Fetches order counts by hour of the day.
 * @param {string} range - e.g., '7d', '30d', '90d', '1y'
 */
export const fetchOrdersByHour = (range = "30d") => {
  return API.get(`/admin/stats/orders-by-hour?range=${range}`)
    .then(handleResponse)
    .catch(handleError);
};

// --- Order Management API ---

/**
 * Fetches all orders (paginated) for the admin orders page.
 * Assumes backend route is GET /api/admin/orders
 */
export const getAllOrders = (page = 1, limit = 10) => {
  return API.get("/admin/orders", {
    params: { page, limit },
  })
    .then(handleResponse) // Expects { orders: [], totalPages, currentPage }
    .catch(handleError);
};

/**
 * Updates the status of a specific order.
 * Assumes backend route is PUT /api/admin/orders/:orderId/status
 */
export const updateOrderStatus = (orderId, status) => {
  // Note: Your route file has /:id/status
  return API.put(`/admin/orders/${orderId}/status`, { status })
    .then(handleResponse) // Expects the updated order
    .catch(handleError);
};

// ===================================
// UPDATED USER MANAGEMENT API
// ===================================

/**
 * Fetches all users (paginated) with filters.
 */
export const getAllUsers = (
  page = 1,
  limit = 10,
  search = "",
  role = "",
  status = ""
) => {
  return API.get("/admin/users", {
    params: { page, limit, search, role, status },
  })
    .then(handleResponse) // Expects { users: [], totalPages, currentPage }
    .catch(handleError);
};

/**
 * Fetches a single user's details and stats.
 */
export const getUserDetails = (userId) => {
  return API.get(`/admin/users/${userId}`)
    .then(handleResponse) // Expects { user: {...}, stats: {...} }
    .catch(handleError);
};

/**
 * Updates a user's details (role, status, info).
 */
export const updateUser = (userId, userData) => {
  // userData can be { firstName, lastName, email, role, isActive, preferences }
  return API.put(`/admin/users/${userId}`, userData)
    .then(handleResponse)
    .catch(handleError);
};

/**
 * Deletes a user.
 */
export const deleteUser = (userId) => {
  return API.delete(`/admin/users/${userId}`)
    .then(handleResponse)
    .catch(handleError);
};

/**
 * Fetches a single user's order history.
 */
export const getUserOrders = (userId, page = 1, limit = 5) => {
  return API.get(`/admin/users/${userId}/orders`, {
    params: { page, limit },
  })
    .then(handleResponse) // Expects { orders: [], totalPages, currentPage }
    .catch(handleError);
};

/**
 * (Admin) Forces a password reset email to be sent to a user.
 */
export const adminResetUserPassword = (userId) => {
  return API.post(`/admin/users/${userId}/force-reset-password`)
    .then(handleResponse)
    .catch(handleError);
};

/**
 * (Admin) Resends a verification email to a user.
 */
export const adminResendVerification = (userId) => {
  return API.post(`/admin/users/${userId}/resend-verification`)
    .then(handleResponse)
    .catch(handleError);
};

// --- Product Management API ---

/**
 * Fetches all products (paginated) for the admin products page.
 * Assumes backend route is GET /api/admin/products
 */
export const getAllProductsAdmin = (page = 1, limit = 10) => {
  return API.get("/admin/products", {
    params: { page, limit },
  })
    .then(handleResponse) // Expects { products: [], totalPages, currentPage }
    .catch(handleError);
};

/**
 * Deletes a product.
 * Assumes backend route is DELETE /api/admin/products/:productId
 */
export const deleteProductAdmin = (productId) => {
  return API.delete(`/admin/products/${productId}`)
    .then(handleResponse)
    .catch(handleError);
};

// --- Category Management API ---

/**
 * Fetches all categories for the admin categories page.
 * Assumes backend route is GET /api/categories (public or admin)
 */
export const getAllCategoriesAdmin = () => {
  return API.get("/admin/categories") // Assuming this is the route
    .then(handleResponse)
    .catch(handleError);
};

/**
 * Creates a new category.
 * Assumes backend route is POST /api/admin/categories
 */
export const createCategory = (categoryData) => {
  return API.post("/admin/categories", categoryData)
    .then(handleResponse)
    .catch(handleError);
};

/**
 * Updates an existing category.
 * Assumes backend route is PUT /api/admin/categories/:categoryId
 */
export const updateCategory = (categoryId, categoryData) => {
  return API.put(`/admin/categories/${categoryId}`, categoryData)
    .then(handleResponse)
    .catch(handleError);
};

/**
 * Deletes a category.
 * Assumes backend route is DELETE /api/admin/categories/:categoryId
 */
export const deleteCategory = (categoryId) => {
  return API.delete(`/admin/categories/${categoryId}`)
    .then(handleResponse)
    .catch(handleError);
};

// We can export them all as a default object as well for easy import
const adminAPI = {
  // Dashboard
  fetchDashboardSummary,
  fetchRecentOrders,
  fetchTopProducts,
  fetchCategorySales,
  fetchSalesOverTime,
  fetchOrdersByDay,
  fetchOrdersByHour,
  // Orders
  getAllOrders,
  updateOrderStatus,
  // Users
  getAllUsers,
  getUserDetails, // <-- ADDED
  updateUser, // <-- ADDED
  deleteUser,
  getUserOrders, // <-- ADDED
  adminResetUserPassword, // <-- ADDED
  adminResendVerification, // <-- ADDED
  // Products
  getAllProductsAdmin,
  deleteProductAdmin,
  // Categories
  getAllCategoriesAdmin,
  createCategory,
  updateCategory,
  deleteCategory,
};

export default adminAPI;
