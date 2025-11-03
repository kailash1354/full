import React from "react";
import {
  Box,
  Typography,
  Skeleton,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
} from "@mui/material";
import { Link } from "react-router-dom";
import { useQuery } from "react-query";
import { fetchTopProducts } from "../../../api/admin";

// Helper to format currency
const formatCurrency = (value) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
};

const TopProductsList = ({ dateRange }) => {
  const { data, isLoading, error } = useQuery(
    ["adminTopProducts", dateRange],
    () => fetchTopProducts(dateRange)
  );

  const renderContent = () => {
    if (isLoading) {
      return Array.from(new Array(5)).map((_, index) => (
        <ListItem key={index} sx={{ paddingX: 0 }}>
          <ListItemAvatar>
            <Skeleton
              variant="rectangular"
              width={48}
              height={48}
              sx={{ borderRadius: "8px" }}
            />
          </ListItemAvatar>
          <ListItemText
            primary={<Skeleton variant="text" width="80%" />}
            secondary={<Skeleton variant="text" width="40%" />}
          />
        </ListItem>
      ));
    }

    if (error) {
      return (
        <ListItem>
          <ListItemText
            primary={
              <Typography color="error">Failed to load products.</Typography>
            }
          />
        </ListItem>
      );
    }

    if (!data || data.products.length === 0) {
      return (
        <ListItem>
          <ListItemText
            primary={
              <Typography>No top products found for this period.</Typography>
            }
          />
        </ListItem>
      );
    }

    return data.products.map((product) => (
      <ListItem
        key={product._id}
        sx={{
          paddingX: 0,
          borderBottom: "1px solid rgb(var(--border))",
          "&:last-child": { borderBottom: "none" },
        }}
      >
        <ListItemAvatar>
          <Avatar
            src={product.image}
            variant="rounded"
            sx={{ width: 48, height: 48, borderRadius: "8px" }}
          />
        </ListItemAvatar>
        <ListItemText
          primary={
            <Link to={`/admin/products/edit/${product._id}`}>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 500,
                  color: "rgb(var(--text))",
                  "&:hover": { color: "rgb(var(--primary))" },
                  textOverflow: "ellipsis",
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                }}
              >
                {product.name}
              </Typography>
            </Link>
          }
          secondary={
            <Typography variant="body2" sx={{ color: "rgb(var(--muted))" }}>
              {product.totalSold} sold
            </Typography>
          }
        />
        <Typography
          variant="body2"
          sx={{ fontWeight: 600, color: "rgb(var(--text))", ml: 2 }}
        >
          {formatCurrency(product.totalRevenue)}
        </Typography>
      </ListItem>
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
        Top Products
      </Typography>
      <List sx={{ padding: 0 }}>{renderContent()}</List>
    </Box>
  );
};

export default TopProductsList;
