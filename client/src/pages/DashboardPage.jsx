// src/pages/DashboardPage.jsx
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Box, Typography, Button, Card, CardContent } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const DashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats] = useState({ messages: 0, files: 0, users: 0 });

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  return (
    <Box p={3}>
      <Box display="flex" justifyContent="space-between" mb={4}>
        <Typography variant="h4">Dashboard</Typography>
        <Button
          variant="contained"
          color="error"
          onClick={() => { logout(); navigate('/login'); }}
        >
          Logout
        </Button>
      </Box>

      {user && (
        <Typography variant="h6" gutterBottom>
          Welcome, {user.username} ({user.role})
        </Typography>
      )}

      <Box display="flex" gap={2} flexWrap="wrap" mt={2}>
        {[
          { label: 'Messages', count: stats.messages, to: '/messages' },
          { label: 'Files',    count: stats.files,    to: '/files'    },
          { label: 'Users',    count: stats.users,    to: '/users'    },
        ].map(({ label, count, to }) => (
          <Card key={label} sx={{ flex: '1 1 calc(33% - 16px)', minWidth: 200 }}>
            <CardContent>
              <Typography variant="h5">{label}</Typography>
              <Typography variant="h3">{count}</Typography>
              <Button
                variant="outlined"
                sx={{ mt: 2 }}
                onClick={() => navigate(to)}
              >
                View {label}
              </Button>
            </CardContent>
          </Card>
        ))}
      </Box>
    </Box>
  );
};

export default DashboardPage;