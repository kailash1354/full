import React from "react";
import { Box, Typography, Skeleton } from "@mui/material";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";
import { useQuery } from "react-query";
import { fetchCategorySales } from "../../../api/admin";

// Define colors for the pie chart
const COLORS = [
  "rgb(var(--chart-color-1))",
  "rgb(var(--chart-color-2))",
  "rgb(var(--chart-color-3))",
  "rgb(var(--chart-color-4))",
  "rgb(var(--chart-color-5))",
];

const CategoryPieChart = ({ dateRange }) => {
  const { data, isLoading, error } = useQuery(
    ["adminCategorySales", dateRange],
    () => fetchCategorySales(dateRange)
  );

  // Format data for recharts
  const chartData =
    data?.categories.map((cat) => ({
      name: cat.name,
      value: cat.count,
    })) || [];

  const renderContent = () => {
    if (isLoading) {
      return (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            height: 300,
          }}
        >
          <Skeleton variant="circular" width={200} height={200} />
        </Box>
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
          <Typography color="error">Failed to load category data.</Typography>
        </Box>
      );
    }

    if (chartData.length === 0) {
      return (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            height: 300,
          }}
        >
          <Typography>No category sales data for this period.</Typography>
        </Box>
      );
    }

    return (
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            outerRadius={100}
            fill="#8884d8"
            dataKey="value"
            nameKey="name"
          >
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={COLORS[index % COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "rgb(var(--card))",
              borderColor: "rgb(var(--border))",
              borderRadius: "8px",
            }}
          />
          <Legend
            layout="vertical"
            align="right"
            verticalAlign="middle"
            iconType="circle"
          />
        </PieChart>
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
        Sales by Category
      </Typography>
      {renderContent()}
    </Box>
  );
};

export default CategoryPieChart;
