import React, { useState, useEffect, useCallback } from "react";
import {
  Container,
  Typography,
  CircularProgress,
  Alert,
  Box,
  Paper,
  Grid,
  Avatar,
  Tabs,
  Tab,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Chip as MuiChip,
  Switch,
  FormControlLabel,
} from "@mui/material";
import {
  Person as PersonIcon,
  ShoppingCart as ShoppingCartIcon,
  ListAlt as ListAltIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Block as BlockIcon,
  AdminPanelSettings as AdminPanelSettingsIcon,
  CalendarToday as CalendarTodayIcon,
  AttachMoney as AttachMoneyIcon,
  Login as LoginIcon,
  Home as HomeIcon,
  Mail as MailIcon,
  Language as LanguageIcon,
  Password as PasswordIcon,
  MarkEmailRead as MarkEmailReadIcon,
} from "@mui/icons-material";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import adminAPI from "../../api/admin";
import Pagination from "../../components/UI/Pagination";
import { useAuth } from "../../contexts/AuthContext";

// Helper function to format the date
const formatDate = (dateString, includeTime = false) => {
  if (!dateString) return "N/A";
  const options = { year: "numeric", month: "short", day: "numeric" };
  if (includeTime) {
    options.hour = "2-digit";
    options.minute = "2-digit";
  }
  return new Date(dateString).toLocaleDateString("en-US", options);
};

// Helper function to format currency
const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
};

// --- Main Component ---
const UserDetailAdmin = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ totalOrders: 0, totalSpent: 0 });
  const [tabIndex, setTabIndex] = useState(0);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogAction, setDialogAction] = useState(null);

  // --- Data Fetching ---
  const fetchUserDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminAPI.getUserDetails(id);
      setUser(data.user);
      setStats(data.stats);
    } catch (err) {
      setError(err.message || "Failed to fetch user details");
      toast.error(err.message || "Failed to fetch user details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchUserDetails();
  }, [fetchUserDetails]);

  // --- Handlers ---
  const handleTabChange = (event, newValue) => {
    setTabIndex(newValue);
  };

  const handleOpenDialog = (action) => {
    if (
      user._id === currentUser._id &&
      (action === "delete" || action === "toggleBlock")
    ) {
      toast.error(`You cannot ${action} your own account.`);
      return;
    }
    setDialogAction(action);
    setDialogOpen(true);
  };

  const handleConfirmAction = () => {
    if (dialogAction === "delete") handleDelete();
    else if (dialogAction === "toggleBlock") handleToggleBlock();
    else if (dialogAction === "resetPassword") handleResetPassword();
    else if (dialogAction === "resendVerification") handleResendVerification();

    setDialogOpen(false);
    setDialogAction(null);
  };

  const handleDelete = async () => {
    const toastId = toast.loading("Deleting user...");
    try {
      await adminAPI.deleteUser(id);
      toast.success("User deleted!", { id: toastId });
      navigate("/admin/users");
    } catch (err) {
      toast.error(err.message || "Failed to delete user.", { id: toastId });
    }
  };

  const handleToggleBlock = async () => {
    const newStatus = !user.isActive;
    const action = newStatus ? "Unblocking" : "Blocking";
    const toastId = toast.loading(`${action} user...`);
    try {
      const updatedUser = await adminAPI.updateUser(id, {
        isActive: newStatus,
      });
      setUser(updatedUser);
      toast.success(`User ${newStatus ? "unblocked" : "blocked"}!`, {
        id: toastId,
      });
    } catch (err) {
      toast.error(err.message || `Failed to ${action.toLowerCase()} user.`, {
        id: toastId,
      });
    }
  };

  const handleResetPassword = async () => {
    const toastId = toast.loading("Sending password reset email...");
    try {
      await adminAPI.adminResetUserPassword(id);
      toast.success("Password reset email sent!", { id: toastId });
    } catch (err) {
      toast.error(err.message || "Failed to send email.", { id: toastId });
    }
  };

  const handleResendVerification = async () => {
    if (user.isVerified) {
      toast.error("User is already verified.");
      return;
    }
    const toastId = toast.loading("Sending verification email...");
    try {
      await adminAPI.adminResendVerification(id);
      toast.success("Verification email sent!", { id: toastId });
    } catch (err) {
      toast.error(err.message || "Failed to send email.", { id: toastId });
    }
  };

  // --- Render Logic ---
  if (loading) {
    return (
      <Container sx={{ display: "flex", justifyContent: "center", mt: 5 }}>
        <CircularProgress />
      </Container>
    );
  }
  if (error) {
    return (
      <Container>
        <Alert severity="error" sx={{ mt: 3 }}>
          {error}
        </Alert>
      </Container>
    );
  }
  if (!user) {
    return (
      <Container>
        <Alert severity="warning" sx={{ mt: 3 }}>
          User not found.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      {/* --- User Header --- */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item>
            <Avatar
              src={user.avatar?.url || ""}
              sx={{ width: 80, height: 80 }}
            />
          </Grid>
          <Grid item xs>
            <Typography variant="h4">{user.fullName}</Typography>
            <Typography variant="body1" color="textSecondary">
              {user.email}
            </Typography>
            <Box sx={{ display: "flex", gap: 1, mt: 1, flexWrap: "wrap" }}>
              <MuiChip
                icon={user.isActive ? <CheckCircleIcon /> : <BlockIcon />}
                label={user.isActive ? "Active" : "Blocked"}
                color={user.isActive ? "success" : "error"}
                size="small"
              />
              <MuiChip
                icon={<AdminPanelSettingsIcon />}
                label={user.role}
                color="primary"
                variant="outlined"
                size="small"
                sx={{ textTransform: "capitalize" }}
              />
              <MuiChip
                icon={user.isVerified ? <CheckCircleIcon /> : <WarningIcon />}
                label={user.isVerified ? "Verified" : "Not Verified"}
                color={user.isVerified ? "info" : "warning"}
                variant="outlined"
                size="small"
              />
            </Box>
          </Grid>
          <Grid item>
            <Box textAlign="right">
              <Typography variant="h6">{stats.totalOrders}</Typography>
              <Typography variant="caption" color="textSecondary">
                Total Orders
              </Typography>
            </Box>
            <Box textAlign="right" mt={1}>
              <Typography variant="h6">
                {formatCurrency(stats.totalSpent)}
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Total Spent
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* --- Tabs --- */}
      <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Tabs
          value={tabIndex}
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab
            label="Details & Actions"
            icon={<PersonIcon />}
            iconPosition="start"
          />
          <Tab
            label="Order History"
            icon={<ShoppingCartIcon />}
            iconPosition="start"
          />
          <Tab
            label="Activity & Logs"
            icon={<ListAltIcon />}
            iconPosition="start"
          />
          <Tab label="Addresses" icon={<HomeIcon />} iconPosition="start" />
        </Tabs>
      </Box>

      {/* --- Tab Panels --- */}
      <TabPanel value={tabIndex} index={0}>
        <UserDetailsActionsPanel
          user={user}
          setUser={setUser}
          onBlock={() => handleOpenDialog("toggleBlock")}
          onDelete={() => handleOpenDialog("delete")}
          onResetPassword={() => handleOpenDialog("resetPassword")}
          onResendVerification={() => handleOpenDialog("resendVerification")}
        />
      </TabPanel>
      <TabPanel value={tabIndex} index={1}>
        <UserOrdersPanel userId={user._id} />
      </TabPanel>
      <TabPanel value={tabIndex} index={2}>
        <UserActivityPanel user={user} />
      </TabPanel>
      <TabPanel value={tabIndex} index={3}>
        <UserAddressesPanel addresses={user.addresses || []} />
      </TabPanel>

      {/* --- Confirmation Dialog --- */}
      <ConfirmationDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onConfirm={handleConfirmAction}
        title={
          dialogAction === "delete"
            ? "Delete User?"
            : dialogAction === "toggleBlock"
            ? user.isActive
              ? "Block User?"
              : "Unblock User?"
            : dialogAction === "resetPassword"
            ? "Send Password Reset?"
            : "Resend Verification?"
        }
        message={
          dialogAction === "delete"
            ? "Are you sure you want to permanently delete this user?"
            : dialogAction === "toggleBlock"
            ? `Are you sure you want to ${
                user.isActive ? "block" : "unblock"
              } this user?`
            : dialogAction === "resetPassword"
            ? `This will send a password reset link to ${user.email}. Are you sure?`
            : `This will send a new verification email to ${user.email}. Are you sure?`
        }
      />
    </Container>
  );
};

// --- Helper Components for Tabs ---

function TabPanel(props) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`user-tabpanel-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

// --- Details & Actions Panel ---
const UserDetailsActionsPanel = ({
  user,
  setUser,
  onBlock,
  onDelete,
  onResetPassword,
  onResendVerification,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    preferences: {
      newsletter: user.preferences?.newsletter || false,
      language: user.preferences?.language || "en",
    },
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "newsletter") {
      setFormData((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, newsletter: checked },
      }));
    } else if (name === "language") {
      setFormData((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, language: value },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSave = async () => {
    const toastId = toast.loading("Saving details...");
    try {
      const { firstName, lastName, email, role, preferences } = formData;
      const updatedUser = await adminAPI.updateUser(user._id, {
        firstName,
        lastName,
        email,
        role,
        preferences,
      });
      setUser(updatedUser); // Update parent state
      toast.success("Details saved!", { id: toastId });
      setIsEditing(false);
    } catch (err) {
      toast.error(err.message || "Failed to save.", { id: toastId });
    }
  };

  const { user: currentUser } = useAuth();
  const isSelf = user._id === currentUser._id;

  return (
    <Grid container spacing={3}>
      {/* --- Edit Details --- */}
      <Grid item xs={12} md={6}>
        <Paper sx={{ p: 3, height: "100%" }}>
          <Typography variant="h6" gutterBottom>
            User Details
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="First Name"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                disabled={!isEditing}
                variant="outlined"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Last Name"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                disabled={!isEditing}
                variant="outlined"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                disabled={!isEditing}
                variant="outlined"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl
                fullWidth
                disabled={!isEditing || isSelf}
                variant="outlined"
              >
                <InputLabel>Role</InputLabel>
                <Select
                  label="Role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                >
                  <MenuItem value="user">User</MenuItem>
                  <MenuItem value="admin">Admin</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth disabled={!isEditing} variant="outlined">
                <InputLabel>Language</InputLabel>
                <Select
                  label="Language"
                  name="language"
                  value={formData.preferences.language}
                  onChange={handleChange}
                >
                  <MenuItem value="en">English</MenuItem>
                  <MenuItem value="es">Spanish</MenuItem>
                  <MenuItem value="fr">French</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.preferences.newsletter}
                    onChange={handleChange}
                    name="newsletter"
                    disabled={!isEditing}
                  />
                }
                label="Subscribed to Newsletter"
              />
            </Grid>
          </Grid>
          <Box sx={{ mt: 3, display: "flex", gap: 2 }}>
            {isEditing ? (
              <>
                <Button variant="contained" onClick={handleSave}>
                  Save
                </Button>
                <Button variant="outlined" onClick={() => setIsEditing(false)}>
                  Cancel
                </Button>
              </>
            ) : (
              <Button variant="contained" onClick={() => setIsEditing(true)}>
                Edit
              </Button>
            )}
          </Box>
        </Paper>
      </Grid>

      {/* --- Actions --- */}
      <Grid item xs={12} md={6}>
        <Paper sx={{ p: 3, height: "100%" }}>
          <Typography variant="h6" gutterBottom>
            Admin Actions
          </Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <Button
              variant="outlined"
              color="info"
              startIcon={<PasswordIcon />}
              onClick={onResetPassword}
            >
              Force Password Reset
            </Button>
            <Button
              variant="outlined"
              color="info"
              startIcon={<MarkEmailReadIcon />}
              onClick={onResendVerification}
              disabled={user.isVerified}
            >
              {user.isVerified
                ? "User is Verified"
                : "Resend Verification Email"}
            </Button>

            <Divider sx={{ my: 1 }} />

            <Typography variant="h6" gutterBottom color="error">
              Danger Zone
            </Typography>
            <Button
              variant="outlined"
              color={user.isActive ? "warning" : "success"}
              startIcon={user.isActive ? <BlockIcon /> : <CheckCircleIcon />}
              onClick={onBlock}
              disabled={isSelf}
            >
              {user.isActive ? "Block User" : "Unblock User"}
            </Button>
            <Button
              variant="contained"
              color="error"
              startIcon={<WarningIcon />}
              onClick={onDelete}
              disabled={isSelf}
            >
              Delete User Permanently
            </Button>
          </Box>
        </Paper>
      </Grid>
    </Grid>
  );
};

// --- Orders Panel ---
const UserOrdersPanel = ({ userId }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const data = await adminAPI.getUserOrders(userId, page, 5);
        setOrders(data.orders);
        setTotalPages(data.totalPages);
      } catch (err) {
        setError(err.message || "Failed to fetch orders");
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [userId, page]);

  if (loading) return <CircularProgress />;
  if (error) return <Alert severity="error">{error}</Alert>;

  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Order History
      </Typography>
      {orders.length === 0 ? (
        <Typography>No orders found for this user.</Typography>
      ) : (
        <>
          <List>
            {orders.map((order, index) => (
              <React.Fragment key={order._id}>
                <ListItem>
                  <ListItemText
                    primary={`Order #${order._id.slice(-6)} - ${order.status}`}
                    secondary={
                      <>
                        {formatDate(order.createdAt)} - $
                        {order.orderItems.length} items - $
                        {formatCurrency(order.totalPrice)}
                      </>
                    }
                  />
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => navigate(`/admin/orders`)}
                  >
                    View Order
                  </Button>
                </ListItem>
                {index < orders.length - 1 && <Divider />}
              </React.Fragment>
            ))}
          </List>
          {totalPages > 1 && (
            <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
              <Pagination
                count={totalPages}
                page={page}
                onChange={(e, value) => setPage(value)}
              />
            </Box>
          )}
        </>
      )}
    </Paper>
  );
};

// --- Activity Panel ---
const UserActivityPanel = ({ user }) => {
  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        User Activity
      </Typography>
      <List>
        <ListItem>
          <ListItemIcon>
            <CalendarTodayIcon />
          </ListItemIcon>
          <ListItemText
            primary="Joined"
            secondary={formatDate(user.createdAt, true)}
          />
        </ListItem>
        <Divider />
        <ListItem>
          <ListItemIcon>
            <LoginIcon />
          </ListItemIcon>
          <ListItemText
            primary="Last Login"
            secondary={formatDate(user.lastLogin, true)}
          />
        </ListItem>
        <Divider />
        <ListItem>
          <ListItemIcon>
            <MailIcon />
          </ListItemIcon>
          <ListItemText
            primary="Newsletter"
            secondary={
              user.preferences?.newsletter ? "Subscribed" : "Not Subscribed"
            }
          />
        </ListItem>
        <Divider />
        <ListItem>
          <ListItemIcon>
            <LanguageIcon />
          </ListItemIcon>
          <ListItemText
            primary="Language"
            secondary={user.preferences?.language || "en"}
          />
        </ListItem>
      </List>

      <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>
        Recent Logins (Last 10)
      </Typography>
      {user.loginHistory && user.loginHistory.length > 0 ? (
        <List dense>
          {[...user.loginHistory].reverse().map((log, index) => (
            <ListItem key={index}>
              <ListItemText
                primary={formatDate(log.timestamp, true)}
                secondary={`IP: ${log.ip || "Unknown"}`}
              />
            </ListItem>
          ))}
        </List>
      ) : (
        <Typography>No login history recorded.</Typography>
      )}
    </Paper>
  );
};

// --- Addresses Panel ---
const UserAddressesPanel = ({ addresses }) => {
  if (!addresses || addresses.length === 0) {
    return (
      <Paper sx={{ p: 2 }}>
        <Typography>No addresses on file for this user.</Typography>
      </Paper>
    );
  }

  const defaultAddress = addresses.find((a) => a.isDefault);
  const otherAddresses = addresses.filter((a) => !a.isDefault);

  return (
    <Grid container spacing={3}>
      {defaultAddress && (
        <Grid item xs={12} md={6}>
          <Paper
            sx={{ p: 2, border: "2px solid", borderColor: "primary.main" }}
          >
            <Typography variant="h6" gutterBottom>
              Default Address ({defaultAddress.type})
            </Typography>
            <Typography variant="body2">{defaultAddress.street}</Typography>
            <Typography variant="body2">
              {defaultAddress.city}, {defaultAddress.state}{" "}
              {defaultAddress.zipCode}
            </Typography>
            <Typography variant="body2">{defaultAddress.country}</Typography>
          </Paper>
        </Grid>
      )}
      {otherAddresses.map((address) => (
        <Grid item xs={12} md={6} key={address._id}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Other Address ({address.type})
            </Typography>
            <Typography variant="body2">{address.street}</Typography>
            <Typography variant="body2">
              {address.city}, {address.state} {address.zipCode}
            </Typography>
            <Typography variant="body2">{address.country}</Typography>
          </Paper>
        </Grid>
      ))}
    </Grid>
  );
};

// --- Confirmation Dialog ---
// You should move this to its own file: /components/UI/ConfirmationDialog.jsx
const ConfirmationDialog = ({ open, onClose, onConfirm, title, message }) => {
  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText>{message}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={onConfirm} color="primary" autoFocus>
          Confirm
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default UserDetailAdmin;
