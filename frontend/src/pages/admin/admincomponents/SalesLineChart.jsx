import React from "react";
import { Box, Typography, Skeleton } from "@mui/material";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { useQuery } from "react-query";
import { fetchSalesOverTime } from "../../../api/admin";

// Helper to format currency
const formatCurrency = (value) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    compactDisplay: "short",
  }).format(value);
};

const SalesLineChart = ({ dateRange }) => {
  const { data, isLoading, error } = useQuery(
    ["adminSalesOverTime", dateRange],
    () => fetchSalesOverTime(dateRange)
  );

  const renderContent = () => {
    if (isLoading) {
      return (
        <Skeleton
          variant="rectangular"
          width="100%"
          height={300}
          sx={{ borderRadius: "8px" }}
        />
      );
    }

    if (error) {
      return (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            height: 300,
          }}
        >
          <Typography color="error">Failed to load sales data.</Typography>
        </Box>
      );
    }

    if (!data || data.sales.length === 0) {
      return (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            height: 300,
          }}
        >
          <Typography>No sales data for this period.</Typography>
        </Box>
      );
    }

    return (
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data.sales}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" />
          <XAxis
            dataKey="date"
            stroke="rgb(var(--muted-foreground))"
            fontSize="12px"
          />
          <YAxis
            stroke="rgb(var(--muted-foreground))"
            fontSize="12px"
            tickFormatter={formatCurrency}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "rgb(var(--card))",
              borderColor: "rgb(var(--border))",
              borderRadius: "8px",
            }}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="Revenue"
            stroke="rgb(var(--chart-color-5))"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="Orders"
            stroke="rgb(var(--chart-color-2))"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    );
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
        sx={{ fontWeight: 600, color: "rgb(var(--text))", mb: 3 }}
      >
        Sales Overview
      </Typography>
      {renderContent()}
    </Box>
  );
};

export default SalesLineChart;
