import { useState, useEffect } from 'react';
import {
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  IconButton,
  Typography,
  CircularProgress,
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  TextField,
  MenuItem,
  Select
} from '@mui/material';
import {
  Person as PersonIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  AdminPanelSettings as AdminIcon,
  LockReset as ResetPasswordIcon
} from '@mui/icons-material';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

const UserList = ({ mode = 'admin', onUserSelect }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [resetPasswordDialogOpen, setResetPasswordDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editForm, setEditForm] = useState({ username: '', email: '', role: 'user' });
  const { user: currentUser } = useAuth();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await api.get('/users');
        setUsers(response.data);
      } catch (err) {
        setError('Failed to load users');
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleDelete = async () => {
    try {
      await api.delete(`/users/${selectedUser._id}`);
      setUsers(users.filter(u => u._id !== selectedUser._id));
      setDeleteDialogOpen(false);
    } catch (err) {
      setError('Failed to delete user');
    }
  };

  const handleEdit = async () => {
    try {
      const response = await api.patch(`/users/${selectedUser._id}`, editForm);
      setUsers(users.map(u => u._id === selectedUser._id ? response.data : u));
      setEditDialogOpen(false);
    } catch (err) {
      setError('Failed to update user');
    }
  };

  const handleResetPassword = async () => {
    try {
      await api.post(`/users/${selectedUser._id}/reset-password`);
      setResetPasswordDialogOpen(false);
    } catch (err) {
      setError('Failed to reset password');
    }
  };

  const openEditDialog = (user) => {
    setSelectedUser(user);
    setEditForm({ username: user.username, email: user.email, role: user.role });
    setEditDialogOpen(true);
  };

  const roleChip = (role) => (
    <Chip
      label={role}
      color={role === 'admin' ? 'primary' : 'default'}
      size="small"
      icon={role === 'admin' ? <AdminIcon fontSize="small" /> : null}
      sx={{ ml: 1 }}
    />
  );

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" mt={4}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Typography color="error" align="center" mt={4}>
        {error}
      </Typography>
    );
  }

  return (
    <Box>
      {mode === 'admin' && (
        <Typography variant="h6" gutterBottom>User Management</Typography>
      )}

      {users.length === 0 ? (
        <Typography>No users found</Typography>
      ) : (
        <List>
          {users.map((user) => (
            <ListItem
              key={user._id}
              button={mode === 'select'}
              onClick={mode === 'select' ? () => onUserSelect?.(user) : undefined}
              secondaryAction={
                mode === 'admin' && currentUser?.role === 'admin' && (
                  <Box>
                    <IconButton
                      edge="end"
                      onClick={() => openEditDialog(user)}
                      disabled={user._id === currentUser.id}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      edge="end"
                      onClick={() => {
                        setSelectedUser(user);
                        setResetPasswordDialogOpen(true);
                      }}
                    >
                      <ResetPasswordIcon />
                    </IconButton>
                    <IconButton
                      edge="end"
                      onClick={() => {
                        setSelectedUser(user);
                        setDeleteDialogOpen(true);
                      }}
                      disabled={user._id === currentUser.id}
                      color="error"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                )
              }
            >
              <ListItemAvatar>
                <Avatar>
                  <PersonIcon />
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    {user.username}
                    {roleChip(user.role)}
                  </Box>
                }
                secondary={user.email}
              />
            </ListItem>
          ))}
        </List>
      )}

      {/* Dialogs only shown in 'admin' mode */}
      {mode === 'admin' && (
        <>
          {/* Edit Dialog */}
          <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)}>
            <DialogTitle>Edit User</DialogTitle>
            <DialogContent sx={{ minWidth: 400 }}>
              <TextField
                margin="dense"
                label="Username"
                fullWidth
                value={editForm.username}
                onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                sx={{ mb: 2 }}
              />
              <TextField
                margin="dense"
                label="Email"
                type="email"
                fullWidth
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                sx={{ mb: 2 }}
              />
              <Select
                value={editForm.role}
                onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                fullWidth
              >
                <MenuItem value="user">User</MenuItem>
                <MenuItem value="admin">Admin</MenuItem>
              </Select>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleEdit} color="primary" variant="contained">Save</Button>
            </DialogActions>
          </Dialog>

          {/* Delete Dialog */}
          <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
            <DialogTitle>Delete User</DialogTitle>
            <DialogContent>
              <Typography>
                Are you sure you want to delete user "{selectedUser?.username}"?
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleDelete} color="error" variant="contained">Delete</Button>
            </DialogActions>
          </Dialog>

          {/* Reset Password Dialog */}
          <Dialog open={resetPasswordDialogOpen} onClose={() => setResetPasswordDialogOpen(false)}>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogContent>
              <Typography>
                Reset password for user "{selectedUser?.username}"?
              </Typography>
              {error && <Typography color="error" sx={{ mt: 2 }}>{error}</Typography>}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setResetPasswordDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleResetPassword} color="primary" variant="contained">Reset</Button>
            </DialogActions>
          </Dialog>
        </>
      )}
    </Box>
  );
};

export default UserList;