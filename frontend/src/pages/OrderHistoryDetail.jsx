// frontend/src/pages/OrderHistoryDetail.jsx
// This is the file you uploaded, which looks correct.
// No changes are needed here.

import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import API from "../api/config";
import LoadingSpinner from "../components/UI/LoadingSpinner";

// Helper to format date
const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const OrderHistoryDetail = () => {
  const { id: orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const { data } = await API.get(`/orders/${orderId}`); // Hits getOrderById
        setOrder(data.order);
      } catch (err) {
        setError("Failed to fetch order details.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <p className="text-red-500 mb-4">{error || "Order not found."}</p>
        <Link to="/orders" className="btn-luxury btn-luxury-primary">
          Back to Order History
        </Link>
      </div>
    );
  }

  // Destructure all the rich data from your advanced backend controller
  const {
    shippingAddress,
    billingAddress,
    orderItems,
    paymentInfo,
    status,
    subtotal,
    shippingPrice,
    taxPrice,
    totalPrice,
    createdAt,
    orderNumber,
  } = order;

  return (
    <>
      <Helmet>
        <title>Order Details - Luxe Heritage</title>
      </Helmet>
      <div className="min-h-screen py-12 md:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <Link
              to="/orders"
              className="text-sm font-medium text-muted hover:text-primary transition-colors flex items-center"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Back to Order History
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
            <div>
              <h1 className="text-2xl md:text-3xl font-heading text-primary">
                Order #{orderNumber || order._id}
              </h1>
              <p className="text-sm text-muted mt-1">
                Placed on {formatDate(createdAt)}
              </p>
            </div>
            <span
              className={`mt-3 sm:mt-0 text-base font-medium px-3 py-1 rounded-full capitalize ${
                status === "delivered"
                  ? "bg-green-100 text-green-800"
                  : status === "shipped"
                  ? "bg-blue-100 text-blue-800"
                  : status === "cancelled"
                  ? "bg-red-100 text-red-800"
                  : "bg-yellow-100 text-yellow-800"
              }`}
            >
              {status}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left Column: Items */}
            <div className="md:col-span-2 bg-surface rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold text-primary mb-4">
                Order Items ({orderItems.length})
              </h2>
              <ul className="divide-y divide-[rgb(var(--border))]">
                {orderItems.map((item) => (
                  <li key={item.product} className="py-4 flex">
                    {/* Assuming item.product is populated or you store image */}
                    {/* <img
                        src={item.product.images?.[0]?.url || "/images/placeholder.jpg"}
                        alt={item.name}
                        className="w-20 h-24 object-cover rounded-md"
                      /> */}
                    <div className="ml-4 flex-1">
                      <h3 className="text-base font-medium text-primary hover:underline">
                        {/* <Link to={`/product/${item.product.slug}`}>{item.name}</Link> */}
                        {item.name}
                      </h3>
                      <p className="text-sm text-muted">Qty: {item.quantity}</p>
                      <p className="text-sm font-medium text-primary mt-2">
                        ₹{item.price.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Column: Summary & Addresses */}
            <div className="md:col-span-1 space-y-6">
              <div className="bg-surface rounded-lg shadow-sm p-6">
                <h2 className="text-xl font-semibold text-primary mb-4">
                  Order Summary
                </h2>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted">Subtotal</span>
                    <span>₹{subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Shipping</span>
                    <span>₹{shippingPrice.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Tax</span>
                    <span>₹{taxPrice.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-primary pt-2 border-t border-[rgb(var(--border))] mt-2">
                    <span>Total</span>
                    <span>₹{totalPrice.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>

              <div className="bg-surface rounded-lg shadow-sm p-6">
                <h2 className="text-xl font-semibold text-primary mb-4">
                  Shipping Address
                </h2>
                <address className="text-sm text-muted not-italic">
                  <p className="font-medium text-primary">
                    {shippingAddress.firstName} {shippingAddress.lastName}
                  </p>
                  <p>{shippingAddress.address}</p>
                  {shippingAddress.addressLine2 && (
                    <p>{shippingAddress.addressLine2}</p>
                  )}
                  <p>
                    {shippingAddress.city}, {shippingAddress.state}{" "}
                    {shippingAddress.zipCode}
                  </p>
                  <p>{shippingAddress.country}</p>
                </address>
              </div>

              {/* Billing Address (from your advanced controller) */}
              {billingAddress && (
                <div className="bg-surface rounded-lg shadow-sm p-6">
                  <h2 className="text-xl font-semibold text-primary mb-4">
                    Billing Address
                  </h2>
                  <address className="text-sm text-muted not-italic">
                    <p className="font-medium text-primary">
                      {billingAddress.firstName} {billingAddress.lastName}
                    </p>
                    <p>{billingAddress.address}</p>
                    {billingAddress.addressLine2 && (
                      <p>{billingAddress.addressLine2}</p>
                    )}
                    <p>
                      {billingAddress.city}, {billingAddress.state}{" "}
                      {billingAddress.zipCode}
                    </p>
                    <p>{billingAddress.country}</p>
                  </address>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default OrderHistoryDetail;
