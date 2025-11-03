// frontend/src/pages/OrderHistory.jsx
import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { ChevronRight, Package } from "lucide-react";
import API from "../api/config"; // Your API config
import LoadingSpinner from "../components/UI/LoadingSpinner";

// Helper to format date
const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        // This hits your `getUserOrders` controller
        const { data } = await API.get("/orders");
        setOrders(data.orders);
      } catch (err) {
        setError("Failed to fetch order history.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Order History - Luxe Heritage</title>
        <meta name="description" content="View your past orders" />
      </Helmet>

      <div className="min-h-screen py-12 md:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-heading text-primary mb-8">
            Order History
          </h1>
          {error && (
            <div className="bg-red-100 text-red-700 p-4 rounded-md mb-6">
              {error}
            </div>
          )}

          {orders.length === 0 && !error ? (
            <div className="text-center bg-surface p-12 rounded-lg shadow-sm">
              <Package className="w-16 h-16 text-muted mx-auto mb-6" />
              <h2 className="text-2xl font-semibold text-primary mb-2">
                No orders found
              </h2>
              <p className="text-muted mb-8">
                You haven't placed any orders with us yet.
              </p>
              <Link to="/shop" className="btn-luxury btn-luxury-primary">
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="bg-surface rounded-lg shadow-sm overflow-hidden">
              <ul className="divide-y divide-[rgb(var(--border))]">
                {orders.map((order) => (
                  <li key={order._id}>
                    <Link
                      to={`/orders/${order._id}`}
                      className="block p-4 sm:p-6 hover:bg-background transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-primary">
                            Order #{order.orderNumber || order._id}
                          </p>
                          <p className="text-sm text-muted mt-1">
                            Placed on {formatDate(order.createdAt)}
                          </p>
                        </div>
                        <div className="mt-3 sm:mt-0 flex-shrink-0">
                          <p className="text-lg font-semibold text-primary text-left sm:text-right">
                            ₹{order.totalPrice.toLocaleString("en-IN")}
                          </p>
                          <p className="text-sm text-muted mt-1 flex items-center justify-start sm:justify-end">
                            {order.orderItems.length} items
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between">
                        <span
                          className={`text-xs font-medium px-2.5 py-0.5 rounded-full capitalize ${
                            order.status === "delivered"
                              ? "bg-green-100 text-green-800"
                              : order.status === "shipped"
                              ? "bg-blue-100 text-blue-800"
                              : order.status === "cancelled"
                              ? "bg-red-100 text-red-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {order.status}
                        </span>
                        <span className="text-sm font-medium text-primary flex items-center">
                          View Details <ChevronRight className="w-4 h-4 ml-1" />
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default OrderHistory;
