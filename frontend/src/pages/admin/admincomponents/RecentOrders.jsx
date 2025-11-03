import React from "react";
import {
  Box,
  Typography,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Avatar,
} from "@mui/material";
import { Link } from "react-router-dom";
import { useQuery } from "react-query";
import { fetchRecentOrders } from "../../../api/admin";

// Helper to format currency
const formatCurrency = (value) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
};

// Helper for status badge
const StatusBadge = ({ status }) => {
  const statusColors = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-blue-100 text-blue-800",
    processing: "bg-purple-100 text-purple-800",
    shipped: "bg-indigo-100 text-indigo-800",
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
        statusColors[status] || "bg-gray-100 text-gray-800"
      }`}
    >
      {status}
    </span>
  );
};

const RecentOrders = () => {
  const { data, isLoading, error } = useQuery(
    "adminRecentOrders",
    fetchRecentOrders
  );

  const renderContent = () => {
    if (isLoading) {
      return Array.from(new Array(5)).map((_, index) => (
        <TableRow key={index}>
          <TableCell>
            <Skeleton variant="text" width={100} />
          </TableCell>
          <TableCell>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Skeleton variant="circular" width={40} height={40} />
              <Skeleton variant="text" width={120} />
            </Box>
          </TableCell>
          <TableCell>
            <Skeleton variant="text" width={80} />
          </TableCell>
          <TableCell>
            <Skeleton variant="text" width={60} />
          </TableCell>
        </TableRow>
      ));
    }

    if (error) {
      return (
        <TableRow>
          <TableCell colSpan={4} align="center">
            <Typography color="error">Failed to load recent orders.</Typography>
          </TableCell>
        </TableRow>
      );
    }

    if (!data || data.orders.length === 0) {
      return (
        <TableRow>
          <TableCell colSpan={4} align="center">
            <Typography>No recent orders found.</Typography>
          </TableCell>
        </TableRow>
      );
    }

    return data.orders.map((order) => (
      <TableRow
        key={order._id}
        sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
      >
        <TableCell component="th" scope="row">
          <Link to={`/admin/orders/${order._id}`}>
            <Typography
              variant="body2"
              sx={{
                fontWeight: 500,
                color: "rgb(var(--primary))",
                "&:hover": { textDecoration: "underline" },
              }}
            >
              {order.orderNumber}
            </Typography>
          </Link>
        </TableCell>
        <TableCell>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Avatar
              src={order.user.avatar?.url || ""}
              sx={{ width: 36, height: 36 }}
            >
              {order.user.firstName[0]}
              {order.user.lastName[0]}
            </Avatar>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                {order.user.firstName} {order.user.lastName}
              </Typography>
              <Typography variant="body2" sx={{ color: "rgb(var(--muted))" }}>
                {order.user.email}
              </Typography>
            </Box>
          </Box>
        </TableCell>
        <TableCell>
          <StatusBadge status={order.status} />
        </TableCell>
        <TableCell align="right">
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {formatCurrency(order.total)}
          </Typography>
        </TableCell>
      </TableRow>
    ));
  };

  return (
    <Box
      sx={{
        backgroundColor: "rgb(var(--card))",
        border: "1px solid rgb(var(--border))",
        borderRadius: "12px",
        padding: "24px",
        height: "100%",
      }}
    >
      <Typography
        variant="h6"
        component="h3"
        sx={{ fontWeight: 600, color: "rgb(var(--text))", mb: 2 }}
      >
        Recent Orders
      </Typography>
      <Box sx={{ overflowX: "auto" }}>
        <Table sx={{ minWidth: 650 }} aria-label="recent orders table">
          <TableHead
            sx={{
              "& .MuiTableCell-root": {
                color: "rgb(var(--muted-foreground))",
                borderBottom: "1px solid rgb(var(--border))",
                fontSize: "0.85rem",
              },
            }}
          >
            <TableRow>
              <TableCell>Order ID</TableCell>
              <TableCell>Customer</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Total</TableCell>
            </TableRow>
          </TableHead>
          <TableBody
            sx={{
              "& .MuiTableCell-root": {
                borderBottom: "1px solid rgb(var(--border))",
                color: "rgb(var(--text))",
                paddingY: "12px",
              },
            }}
          >
            {renderContent()}
          </TableBody>
        </Table>
      </Box>
    </Box>
  );
};

export default RecentOrders;
