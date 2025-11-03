import React from "react";
import { Box, Typography } from "@mui/material";

const StatCard = ({
  title,
  value,
  change,
  changeType,
  icon: Icon,
  color,
  iconBg,
}) => {
  return (
    <Box
      sx={{
        backgroundColor: "rgb(var(--card))",
        border: "1px solid rgb(var(--border))",
        borderRadius: "12px",
        padding: "20px",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <Typography
          sx={{
            fontSize: "0.9rem",
            fontWeight: 500,
            color: "rgb(var(--muted-foreground))",
          }}
        >
          {title}
        </Typography>
        <Box
          sx={{
            width: "40px",
            height: "40px",
            borderRadius: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: iconBg,
          }}
        >
          <Icon style={{ width: "20px", height: "20px", color: color }} />
        </Box>
      </Box>

      <Box sx={{ mt: 2 }}>
        <Typography
          variant="h5"
          component="p"
          sx={{ fontWeight: 600, color: "rgb(var(--text))", mb: 0.5 }}
        >
          {value}
        </Typography>
        <Typography
          sx={{
            fontSize: "0.85rem",
            color:
              changeType === "increase"
                ? "rgb(var(--success))"
                : "rgb(var(--danger))",
          }}
        >
          {change} vs. last period
        </Typography>
      </Box>
    </Box>
  );
};

export default StatCard;
