import React from "react";
import { Box, Typography, Skeleton } from "@mui/material";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { useQuery } from "react-query";
import { fetchOrdersByDay } from "../../../api/admin";

const DailyOrdersBarChart = ({ dateRange }) => {
  const { data, isLoading, error } = useQuery(
    ["adminOrdersByDay", dateRange],
    () => fetchOrdersByDay(dateRange)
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
          <Typography color="error">
            Failed to load daily order data.
          </Typography>
        </Box>
      );
    }

    if (!data || data.dailyOrders.length === 0) {
      return (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            height: 300,
          }}
        >
          <Typography>No order data for this period.</Typography>
        </Box>
      );
    }

    return (
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data.dailyOrders}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" />
          <XAxis
            dataKey="name"
            stroke="rgb(var(--muted-foreground))"
            fontSize="12px"
          />
          <YAxis
            stroke="rgb(var(--muted-foreground))"
            fontSize="12px"
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "rgb(var(--card))",
              borderColor: "rgb(var(--border))",
              borderRadius: "8px",
            }}
          />
          <Bar
            dataKey="Orders"
            fill="rgb(var(--chart-color-3))"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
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
        Orders by Day of Week
      </Typography>
      {renderContent()}
    </Box>
  );
};

export default DailyOrdersBarChart;
