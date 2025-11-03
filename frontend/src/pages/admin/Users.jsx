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
  Avatar,
  IconButton,
  Tooltip,
  Switch,
  FormControlLabel,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Grid,
} from "@mui/material";
import {
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
} from "@mui/icons-material";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import adminAPI from "../../api/admin";
import Pagination from "../../components/UI/Pagination";
import ConfirmationDialog from "../../components/UI/ConfirmationDialog";

// Helper function to format the date
const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  // Confirmation Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);

  // Filters
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");

  const navigate = useNavigate();
  const { user: currentUser } = useAuth(); // Get current admin user

  // Memoized fetch function
  const fetchUsers = useCallback(
    async (currentPage, currentSearch, currentRole, currentStatus) => {
      setLoading(true);
      setError(null);
      try {
        const data = await adminAPI.getAllUsers(
          currentPage,
          10,
          currentSearch,
          currentRole,
          currentStatus
        );
        setUsers(data.users);
        setTotalPages(data.totalPages);
        setPage(data.currentPage);
      } catch (err) {
        console.error("Error fetching users:", err);
        setError(err.message || "Failed to fetch users.");
        toast.error(err.message || "Failed to fetch users");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Debounced search effect
  useEffect(() => {
    const handler = setTimeout(() => {
      if (page !== 1) {
        setPage(1); // Reset to page 1 on new search, which triggers the next useEffect
      } else {
        fetchUsers(1, search, role, status);
      }
    }, 500); // 500ms delay
    return () => clearTimeout(handler);
  }, [search, role, status]);

  // Fetch on page change
  useEffect(() => {
    fetchUsers(page, search, role, status);
  }, [page, fetchUsers]);

  // --- Handlers ---

  const handlePageChange = (event, value) => {
    setPage(value);
  };

  const handleToggleActive = async (user) => {
    if (user._id === currentUser._id) {
      toast.error("You cannot block your own account.");
      return;
    }

    const newStatus = !user.isActive;
    const action = newStatus ? "Unblocking" : "Blocking";
    const toastId = toast.loading(`${action} user...`);

    try {
      await adminAPI.updateUser(user._id, { isActive: newStatus });
      setUsers((prevUsers) =>
        prevUsers.map((u) =>
          u._id === user._id ? { ...u, isActive: newStatus } : u
        )
      );
      toast.success(`User ${newStatus ? "unblocked" : "blocked"}!`, {
        id: toastId,
      });
    } catch (err) {
      toast.error(err.message || `Failed to ${action.toLowerCase()} user.`, {
        id: toastId,
      });
      console.error(err);
      // Revert switch on error
      setUsers((prevUsers) =>
        prevUsers.map((u) =>
          u._id === user._id ? { ...u, isActive: user.isActive } : u
        )
      );
    }
  };

  const handleDeleteClick = (userId) => {
    if (userId === currentUser._id) {
      toast.error("You cannot delete your own account.");
      return;
    }
    setSelectedUserId(userId);
    setDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedUserId) return;

    const toastId = toast.loading("Deleting user...");
    try {
      await adminAPI.deleteUser(selectedUserId);
      setUsers((prevUsers) =>
        prevUsers.filter((u) => u._id !== selectedUserId)
      );
      toast.success("User deleted!", { id: toastId });
    } catch (err) {
      toast.error(err.message || "Failed to delete user.", { id: toastId });
      console.error(err);
    } finally {
      setDialogOpen(false);
      setSelectedUserId(null);
    }
  };

  const handleViewDetails = (userId) => {
    navigate(`/admin/users/${userId}`);
  };

  // --- Render Logic ---

  if (error && !loading) {
    return (
      <Container>
        <Alert severity="error" sx={{ mt: 3 }}>
          {error}
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Customer Management
      </Typography>

      {/* --- Filter Bar --- */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Search by name or email"
              variant="outlined"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Grid>
          <Grid item xs={6} sm={3}>
            <FormControl fullWidth>
              <InputLabel>Role</InputLabel>
              <Select
                value={role}
                label="Role"
                onChange={(e) => setRole(e.target.value)}
              >
                <MenuItem value="">All Roles</MenuItem>
                <MenuItem value="user">User</MenuItem>
                <MenuItem value="admin">Admin</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={6} sm={3}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={status}
                label="Status"
                onChange={(e) => setStatus(e.target.value)}
              >
                <MenuItem value="">All Statuses</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Blocked</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      {/* --- Users Table --- */}
      {loading && users.length === 0 ? (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 5 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>User</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Joined</TableCell>
                <TableCell>Last Login</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user._id} hover>
                  <TableCell>
                    <Box sx={{ display: "flex", alignItems: "center" }}>
                      <Avatar
                        src={user.avatar?.url || ""}
                        sx={{ mr: 2, width: 40, height: 40 }}
                      />
                      <Box>
                        <Typography variant="body2" fontWeight="600">
                          {user.firstName} {user.lastName}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {user.email}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography
                      variant="body2"
                      sx={{
                        color:
                          user.role === "admin"
                            ? "primary.main"
                            : "text.secondary",
                        fontWeight: user.role === "admin" ? "bold" : "normal",
                        textTransform: "capitalize",
                      }}
                    >
                      {user.role}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={user.isActive}
                          onChange={() => handleToggleActive(user)}
                          color={user.isActive ? "success" : "default"}
                          disabled={user._id === currentUser._id}
                        />
                      }
                      label={user.isActive ? "Active" : "Blocked"}
                    />
                  </TableCell>
                  <TableCell>{formatDate(user.createdAt)}</TableCell>
                  <TableCell>{formatDate(user.lastLogin)}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="View Details">
                      <IconButton onClick={() => handleViewDetails(user._id)}>
                        <VisibilityIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete User">
                      <span>
                        <IconButton
                          onClick={() => handleDeleteClick(user._id)}
                          disabled={user._id === currentUser._id}
                          color="error"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* --- Pagination --- */}
      {totalPages > 1 && (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 4 }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={handlePageChange}
          />
        </Box>
      )}

      {/* --- Confirmation Dialog --- */}
      <ConfirmationDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete User?"
        message="Are you sure you want to delete this user? This action is permanent and cannot be undone."
      />
    </Container>
  );
};

export default AdminUsers;
