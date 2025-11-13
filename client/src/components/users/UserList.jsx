// src/components/users/UserList.jsx
import { useState, useEffect } from 'react';
import {
  List, ListItemButton, ListItemAvatar, Avatar, IconButton,
  Typography, CircularProgress, Box, Button, Dialog,
  DialogTitle, DialogContent, DialogActions,
  Chip, TextField, MenuItem, Select, ListItemText
} from '@mui/material';
import {
  Person as PersonIcon, Edit as EditIcon, Delete as DeleteIcon,
  AdminPanelSettings as AdminIcon, LockReset as ResetPasswordIcon
} from '@mui/icons-material';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

const UserList = ({ mode = 'admin', onUserSelect }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [dialogs, setDialogs] = useState({
    delete: false,
    edit: false,
    reset: false
  });
  const [selectedUser, setSelectedUser] = useState(null);
  const [editForm, setEditForm] = useState({ username: '', email: '', role: 'user' });
  const { user: me } = useAuth();

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/users');
        setUsers(data);
      } catch {
        setError('Failed to load users');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Box mt={4} textAlign="center"><CircularProgress/></Box>;
  if (error)   return <Typography color="error" align="center">{error}</Typography>;

  const roleChip = role => (
    <Chip
      label={role}
      color={role === 'admin' ? 'primary' : 'default'}
      size="small"
      icon={role === 'admin' ? <AdminIcon fontSize="small"/> : null}
      sx={{ ml: 1 }}
    />
  );

  return (
    <Box>
      {mode === 'admin' && <Typography variant="h6" gutterBottom>User Management</Typography>}
      {users.length === 0 ? (
        <Typography>No users found</Typography>
      ) : (
        <List>
          {users.map(u => (
            <ListItemButton
              key={u._id}
              onClick={mode === 'select' ? () => { 
                if (onUserSelect) onUserSelect(u); 
              } : undefined}
            >
              <ListItemAvatar>
                <Avatar><PersonIcon/></Avatar>
              </ListItemAvatar>

              <ListItemText
                primary={<Box display="flex" alignItems="center">{u.username}{roleChip(u.role)}</Box>}
                secondary={u.email}
              />

              {mode === 'admin' && me?.role === 'admin' && me.id !== u._id && (
                <Box>
                  <IconButton onClick={e => {
                    e.stopPropagation();
                    setSelectedUser(u);
                    setEditForm({ username: u.username, email: u.email, role: u.role });
                    setDialogs(d => ({ ...d, edit: true }));
                  }}><EditIcon/></IconButton>

                  <IconButton onClick={e => {
                    e.stopPropagation();
                    setSelectedUser(u);
                    setDialogs(d => ({ ...d, reset: true }));
                  }}><ResetPasswordIcon/></IconButton>

                  <IconButton onClick={e => {
                    e.stopPropagation();
                    setSelectedUser(u);
                    setDialogs(d => ({ ...d, delete: true }));
                  }} color="error"><DeleteIcon/></IconButton>
                </Box>
              )}
            </ListItemButton>
          ))}
        </List>
      )}

      {/* Edit */}
      <Dialog open={dialogs.edit} onClose={() => setDialogs(d => ({ ...d, edit: false }))}>
        <DialogTitle>Edit User</DialogTitle>
        <DialogContent sx={{ minWidth: 400 }}>
          <TextField
            margin="dense"
            label="Username"
            fullWidth
            value={editForm.username}
            onChange={e => setEditForm(f => ({ ...f, username: e.target.value }))}
          />
          <TextField
            margin="dense"
            label="Email"
            type="email"
            fullWidth
            value={editForm.email}
            onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))}
          />
          <Select
            fullWidth
            value={editForm.role}
            onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}
          >
            <MenuItem value="user">User</MenuItem>
            <MenuItem value="admin">Admin</MenuItem>
          </Select>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogs(d => ({ ...d, edit: false }))}>Cancel</Button>
          <Button
            onClick={async () => {
              try {
                const { data } = await api.patch(`/users/${selectedUser._id}`, editForm);
                setUsers(us => us.map(u => u._id === data._id ? data : u));
                setDialogs(d => ({ ...d, edit: false }));
              } catch {
                setError('Failed to update user');
              }
            }} variant="contained"
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete */}
      <Dialog open={dialogs.delete} onClose={() => setDialogs(d => ({ ...d, delete: false }))}>
        <DialogTitle>Delete User</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete “{selectedUser?.username}”?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogs(d => ({ ...d, delete: false }))}>Cancel</Button>
          <Button
            onClick={async () => {
              try {
                await api.delete(`/users/${selectedUser._id}`);
                setUsers(us => us.filter(u => u._id !== selectedUser._id));
                setDialogs(d => ({ ...d, delete: false }));
              } catch {
                setError('Failed to delete user');
              }
            }} color="error" variant="contained"
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reset Password */}
      <Dialog open={dialogs.reset} onClose={() => setDialogs(d => ({ ...d, reset: false }))}>
        <DialogTitle>Reset Password</DialogTitle>
        <DialogContent>
          <Typography>Reset password for “{selectedUser?.username}”?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogs(d => ({ ...d, reset: false }))}>Cancel</Button>
          <Button
            onClick={async () => {
              try {
                await api.post(`/users/${selectedUser._id}/reset-password`);
                setDialogs(d => ({ ...d, reset: false }));
              } catch {
                setError('Failed to reset password');
              }
            }} variant="contained"
          >
            Reset
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default UserList;