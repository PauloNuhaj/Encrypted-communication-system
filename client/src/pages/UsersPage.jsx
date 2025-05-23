import { useState, useEffect } from 'react';
import { Box, Typography, List, ListItem, ListItemText, Avatar, CircularProgress } from '@mui/material';
import api from "@/utils/api";

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await api.get('/users');
        setUsers(response.data);
      } catch (error) {
        console.error('Failed to fetch users:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Users
      </Typography>
      
      {users.length === 0 ? (
        <Typography>No users found</Typography>
      ) : (
        <List>
          {users.map((user) => (
            <ListItem key={user._id}>
              <Avatar sx={{ mr: 2 }}>
                {user.username.charAt(0).toUpperCase()}
              </Avatar>
              <ListItemText
                primary={user.username}
                secondary={`Email: ${user.email} | Role: ${user.role}`}
              />
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
};

export default UsersPage;