// frontend/src/pages/OrderConfirmation.jsx
import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import API from "../api/config.js";
import { CheckCircle } from "lucide-react";

const OrderConfirmation = () => {
  const { id: orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const { data } = await API.get(`/orders/${orderId}`);
        setOrder(data.order);
      } catch (err) {
        console.error("Error fetching order:", err);
        setError("Failed to load order details.");
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [orderId]);

  if (loading) {
    return <div>Loading order confirmation...</div>;
  }

  if (error) {
    return <div className="text-red-500">{error}</div>;
  }

  if (!order) {
    return <div>Order not found.</div>;
  }

  return (
    <div className="container mx-auto max-w-2xl p-4 mt-10">
      <div className="flex flex-col items-center text-center">
        <CheckCircle className="text-green-500 w-24 h-24 mb-6" />
        <h1 className="text-3xl font-bold mb-2">Thank you for your order!</h1>
        <p className="text-lg text-gray-600 mb-6">
          Your order has been placed successfully.
        </p>
        <p className="mb-4">
          Order ID: <span className="font-semibold">{order._id}</span>
        </p>

        <div className="w-full bg-white p-6 rounded-lg shadow-md text-left mb-6">
          <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
          {order.orderItems.map((item) => (
            <div
              key={item.product}
              className="flex justify-between items-center py-2 border-b"
            >
              <div>
                <span className="font-semibold">{item.name}</span>
                <span className="text-sm text-gray-500 ml-2">
                  x {item.quantity}
                </span>
              </div>
              <span>${item.price.toFixed(2)}</span>
            </div>
          ))}
          <div className="flex justify-between font-bold mt-4">
            <span>Total</span>
            <span>${order.totalPrice.toFixed(2)}</span>
          </div>
        </div>

        <div className="w-full bg-white p-6 rounded-lg shadow-md text-left mb-6">
          <h2 className="text-xl font-semibold mb-4">Shipping To</h2>
          <p>{order.shippingAddress.name}</p>
          <p>{order.shippingAddress.line1}</p>
          {order.shippingAddress.line2 && <p>{order.shippingAddress.line2}</p>}
          <p>
            {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
            {order.shippingAddress.postalCode}
          </p>
          <p>{order.shippingAddress.country}</p>
        </div>

        <Link
          to="/shop"
          className="bg-black text-white rounded-md py-3 px-6 font-semibold"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
};

export default OrderConfirmation;
