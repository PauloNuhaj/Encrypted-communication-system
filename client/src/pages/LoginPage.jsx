import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Box, TextField, Button, Typography, Container, Paper } from '@mui/material';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [error, setError] = useState('');
  const [showMfa, setShowMfa] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
  
    // Nëse MFA është i kërkuar por nuk është dhënë ende
    if (showMfa && !mfaCode) {
      setError('Please enter MFA code.');
      return;
    }
  
    const result = await login(email, password, mfaCode);
    console.log('Login result:', result);
  
    if (!result.success) {
      if (result.error.includes('MFA')) {
        setShowMfa(true);
        setError('Multi-factor authentication required. Please enter the code.');
      } else {
        setError(result.error);
      }
    } else {
      navigate('/dashboard'); // ose ku e dërgon userin pas login-it të suksesshëm
    }
  };
  

  return (
    <Container maxWidth="sm">
      <Paper elevation={3} sx={{ p: 4, mt: 8 }}>
        <Typography variant="h4" align="center" gutterBottom>
          Secure Communication Platform
        </Typography>
        <Typography variant="h5" align="center" gutterBottom>
          Login
        </Typography>
        
        {error && (
          <Typography color="error" align="center" sx={{ mb: 2 }}>
            {error}
          </Typography>
        )}
        
        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
          <TextField
            label="Email"
            type="email"
            fullWidth
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <TextField
            label="Password"
            type="password"
            fullWidth
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          
          {showMfa && (
            <TextField
              label="MFA Code"
              fullWidth
              margin="normal"
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              required
            />
          )}
          
          <Button
            type="submit"
            variant="contained"
            fullWidth
            sx={{ mt: 3, mb: 2 }}
          >
            Login
          </Button>
          
          <Typography align="center">
            Don't have an account?{' '}
            <Button onClick={() => navigate('/register')} color="primary">
              Register
            </Button>
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
};

export default LoginPage;