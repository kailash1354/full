import React, { useState, useEffect, useCallback } from "react";
import {
  Container,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Alert,
  Box,
  Select,
  MenuItem,
  FormControl,
} from "@mui/material";
import { toast } from "react-hot-toast"; // Assuming you use react-hot-toast
import adminAPI from "../../api/admin"; // Import our new admin API
import Pagination from "../../components/UI/Pagination"; // Using your pagination component

// Helper function to format the date
const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

// Helper function to format currency
const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD", // Change to your default currency
  }).format(amount);
};

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  // Memoized fetch function
  const fetchOrders = useCallback(async (currentPage) => {
    setLoading(true);
    setError(null);
    try {
      // Fetch data using our adminAPI
      const data = await adminAPI.getAllOrders(currentPage, 10); // 10 orders per page

      // Assuming API returns { orders: [], totalPages: 0, currentPage: 0 }
      if (data.orders) {
        setOrders(data.orders);
        setTotalPages(data.totalPages);
        setPage(data.currentPage);
      } else {
        // Handle cases where data might be just an array (fallback)
        setOrders(data);
        setTotalPages(1); // Default to 1 page if no pagination data
      }
    } catch (err) {
      console.error("Error fetching orders:", err);
      setError(err.response?.data?.message || "Failed to fetch orders.");
      toast.error("Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial data fetch on component mount
  useEffect(() => {
    fetchOrders(page);
  }, [fetchOrders, page]);

  // Handler for changing order status
  const handleStatusChange = async (orderId, newStatus) => {
    try {
      // Call the API to update the status
      const updatedOrder = await adminAPI.updateOrderStatus(orderId, newStatus);

      // Update the status in our local state
      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order._id === orderId ? { ...order, status: newStatus } : order
        )
      );
      toast.success("Order status updated!");
    } catch (err) {
      console.error("Error updating status:", err);
      toast.error(err.response?.data?.message || "Failed to update status.");
    }
  };

  // Handler for changing page
  const handlePageChange = (event, value) => {
    setPage(value);
  };

  // Render loading state
  if (loading) {
    return (
      <Container sx={{ display: "flex", justifyContent: "center", mt: 5 }}>
        <CircularProgress />
      </Container>
    );
  }

  // Render error state
  if (error) {
    return (
      <Container>
        <Alert severity="error" sx={{ mt: 3 }}>
          {error}
        </Alert>
      </Container>
    );
  }

  // Render main content
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Manage Orders
      </Typography>

      {orders.length === 0 ? (
        <Typography>No orders found.</Typography>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Order ID</TableCell>
                <TableCell>Customer</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Total</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Items</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order._id}>
                  <TableCell>
                    <Typography
                      variant="body2"
                      component="div"
                      sx={{ wordBreak: "break-all" }}
                    >
                      {order._id}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {order.user?.firstName || "Guest"}{" "}
                    {order.user?.lastName || ""}
                    <br />
                    <Typography variant="caption" color="textSecondary">
                      {order.user?.email || order.shippingAddress?.email}
                    </Typography>
                  </TableCell>
                  <TableCell>{formatDate(order.createdAt)}</TableCell>
                  <TableCell>{formatCurrency(order.totalPrice)}</TableCell>
                  <TableCell>
                    <FormControl size="small" sx={{ minWidth: 120 }}>
                      <Select
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(order._id, e.target.value)
                        }
                      >
                        <MenuItem value="Pending">Pending</MenuItem>
                        <MenuItem value="Processing">Processing</MenuItem>
                        <MenuItem value="Shipped">Shipped</MenuItem>
                        <MenuItem value="Delivered">Delivered</MenuItem>
                        <MenuItem value="Cancelled">Cancelled</MenuItem>
                      </Select>
                    </FormControl>
                  </TableCell>
                  <TableCell>{order.orderItems.length}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 4 }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={handlePageChange}
          />
        </Box>
      )}
    </Container>
  );
};

export default AdminOrders;
