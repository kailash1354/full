import React from "react";
import { Box, Typography, Skeleton, Grid, Tooltip } from "@mui/material";
import { useQuery } from "react-query";
import { fetchOrdersByHour } from "../../../api/admin";

const PeakTimeGrid = ({ dateRange }) => {
  const { data, isLoading, error } = useQuery(
    ["adminOrdersByHour", dateRange],
    () => fetchOrdersByHour(dateRange)
  );

  const hourlyData = data?.hourlyOrders || [];
  const maxOrders = Math.max(...hourlyData.map((h) => h.orders), 0);

  // Function to get opacity based on order count
  const getOpacity = (orders) => {
    if (maxOrders === 0) return 0.1; // Base opacity if no orders
    return Math.max(0.1, orders / maxOrders); // Opacity from 10% to 100%
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <Grid container spacing={1}>
          {Array.from(new Array(24)).map((_, index) => (
            <Grid item xs={2} key={index}>
              <Skeleton
                variant="rectangular"
                width="100%"
                height={40}
                sx={{ borderRadius: "4px" }}
              />
            </Grid>
          ))}
        </Grid>
      );
    }

    if (error) {
      return (
        <Typography color="error">Failed to load peak time data.</Typography>
      );
    }

    return (
      <Grid container spacing={1}>
        {hourlyData.map(({ hour, orders }) => {
          const ampm = hour < 12 ? "AM" : "PM";
          const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
          const title = `${displayHour}:00 ${ampm} - ${orders} orders`;

          return (
            <Grid item xs={2} key={hour}>
              <Tooltip title={title} placement="top">
                <Box
                  sx={{
                    width: "100%",
                    height: "40px",
                    backgroundColor: "rgb(var(--chart-color-4))",
                    borderRadius: "4px",
                    opacity: getOpacity(orders),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.7rem",
                    fontWeight: 500,
                    color: "#fff",
                  }}
                >
                  {/* Optionally show hour text on most opaque blocks */}
                  {getOpacity(orders) > 0.8 ? `${displayHour}${ampm[0]}` : ""}
                </Box>
              </Tooltip>
            </Grid>
          );
        })}
      </Grid>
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
        Peak Order Times
      </Typography>
      {renderContent()}
    </Box>
  );
};

export default PeakTimeGrid;
