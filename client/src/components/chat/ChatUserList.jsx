import { useState, useEffect } from 'react';
import { List, ListItem, ListItemText, CircularProgress, Typography, Box } from '@mui/material';
import api from '../../utils/api';

const ChatUserList = ({ onSelectUser, selectedUserId }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await api.get('/users');
        setUsers(res.data);
      } catch (err) {
        setError('Failed to load users');
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  if (loading) return <CircularProgress />;
  if (error) return <Typography color="error">{error}</Typography>;

  return (
    <Box sx={{ width: 300, borderRight: '1px solid #ccc', height: '100vh', overflowY: 'auto' }}>
      <List>
        {users.map((user) => (
          <ListItem
            button
            key={user._id}
            selected={selectedUserId === user._id}
            onClick={() => onSelectUser(user)}
          >
            <ListItemText primary={user.username} secondary={user.email} />
          </ListItem>
        ))}
      </List>
    </Box>
  );
};

export default ChatUserList;