// frontend/src/App.jsx
import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { QueryClient, QueryClientProvider } from "react-query";
import { Toaster } from "react-hot-toast"; // <-- NEW IMPORT

// --- CONTEXT PROVIDERS ---
import { AuthProvider } from "./contexts/AuthContext";
import { CartProvider } from "./contexts/CartContext";
import { WishlistProvider } from "./contexts/WishlistContext";
import { ViewHistoryProvider } from "./contexts/ViewHistoryContext";
import { ThemeProvider } from "./contexts/ThemeContext"; // Assuming you have this

// --- UI & LAYOUT ---
import Layout from "./components/Layout/Layout";
import AdminLayout from "./components/Layout/AdminLayout";
import LoadingSpinner from "./components/UI/LoadingSpinner";

// --- ROUTING ---
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";

// --- PAGE IMPORTS (Lazy Loaded) ---
const Home = lazy(() => import("./pages/Home"));
const Shop = lazy(() => import("./pages/Shop"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const OrderConfirmation = lazy(() => import("./pages/OrderConfirmation"));
const OrderHistory = lazy(() => import("./pages/OrderHistory"));
const OrderHistoryDetail = lazy(() => import("./pages/OrderHistoryDetail"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const About = lazy(() => import("./pages/About"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail"));
const ResendVerification = lazy(() => import("./pages/ResendVerification"));
const LookbookDetail = lazy(() => import("./pages/LookbookDetail"));

// --- ADMIN PAGES (Lazy Loaded) ---
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const AdminProducts = lazy(() => import("./pages/admin/Products"));
const AdminCategories = lazy(() => import("./pages/admin/Categories"));
const AdminOrders = lazy(() => import("./pages/admin/Orders"));
const AdminUsers = lazy(() => import("./pages/admin/Users"));
const UserDetailAdmin = lazy(() => import("./pages/admin/UserDetailAdmin"));
const AdminSettings = lazy(() => import("./pages/admin/Settings"));

// --- Query Client ---
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <ViewHistoryProvider>
                  <ThemeProvider>
                    {/* =================================== */}
                    {/* ===           FIX START         === */}
                    {/* =================================== */}
                    <Toaster
                      position="bottom-right"
                      toastOptions={{
                        // Define default options
                        duration: 3000,
                        // Your requested styles
                        style: {
                          background: "#d3d3d3", // Gray background
                          color: "#0b0b0b", // Dark black text
                          fontWeight: "700", // Bold text
                        },

                        // Default styles for specific types
                        success: {
                          style: {
                            background: "#d3d3d3", // Gray
                            color: "#0b0b0b", // Black
                          },
                        },
                        error: {
                          style: {
                            background: "#ef4444", // Red for errors
                            color: "#ffffff", // White text for errors
                            fontWeight: "700",
                          },
                        },
                      }}
                    />
                    {/* =================================== */}
                    {/* ===           FIX END           === */}
                    {/* =================================== */}
                    <Suspense
                      fallback={
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            minHeight: "100vh",
                          }}
                        >
                          <LoadingSpinner size="large" />
                        </div>
                      }
                    >
                      <Routes>
                        {/* Admin Routes */}
                        <Route
                          path="/admin"
                          element={
                            <AdminRoute>
                              <AdminLayout />
                            </AdminRoute>
                          }
                        >
                          <Route index element={<Dashboard />} />
                          <Route path="dashboard" element={<Dashboard />} />
                          <Route path="products" element={<AdminProducts />} />
                          <Route
                            path="categories"
                            element={<AdminCategories />}
                          />
                          <Route path="orders" element={<AdminOrders />} />
                          <Route path="users" element={<AdminUsers />} />
                          <Route
                            path="users/:id"
                            element={<UserDetailAdmin />}
                          />
                          <Route path="settings" element={<AdminSettings />} />
                        </Route>

                        {/* Public Routes */}
                        <Route path="/" element={<Layout />}>
                          <Route index element={<Home />} />
                          <Route path="shop" element={<Shop />} />
                          <Route
                            path="product/:slug"
                            element={<ProductDetail />}
                          />
                          <Route path="login" element={<Login />} />
                          <Route path="register" element={<Register />} />
                          <Route path="cart" element={<Cart />} />
                          <Route
                            path="checkout"
                            element={
                              <ProtectedRoute>
                                <Checkout />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="order-confirmation"
                            element={<OrderConfirmation />}
                          />
                          <Route
                            path="order-history"
                            element={
                              <ProtectedRoute>
                                <OrderHistory />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="order/:id"
                            element={
                              <ProtectedRoute>
                                <OrderHistoryDetail />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="wishlist"
                            element={
                              <ProtectedRoute>
                                <Wishlist />
                              </ProtectedRoute>
                            }
                          />
                          <Route path="about" element={<About />} />
                          <Route
                            path="forgot-password"
                            element={<ForgotPassword />}
                          />
                          <Route
                            path="reset-password/:token"
                            element={<ResetPassword />}
                          />
                          <Route
                            path="verify-email/:token"
                            element={<VerifyEmail />}
                          />
                          <Route
                            path="resend-verification"
                            element={<ResendVerification />}
                          />
                          <Route
                            path="lookbook/:slug"
                            element={<LookbookDetail />}
                          />
                        </Route>
                      </Routes>
                    </Suspense>
                  </ThemeProvider>
                </ViewHistoryProvider>
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

export default App;
