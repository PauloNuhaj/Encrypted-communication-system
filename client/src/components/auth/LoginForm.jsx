import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  TextField, 
  Button, 
  Box, 
  Typography, 
  CircularProgress,
  Alert,
  Grid,
  Link
} from '@mui/material';
import { Lock as LockIcon, Email as EmailIcon } from '@mui/icons-material';

const LoginForm = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showMfa, setShowMfa] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const result = await login(email, password, showMfa ? mfaCode : null);
      
      if (result.success) {
        navigate('/dashboard');
      } else if (result.error.includes('MFA')) {
        setShowMfa(true);
        setError(result.error);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <TextField
        fullWidth
        margin="normal"
        label="Email Address"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        InputProps={{
          startAdornment: <EmailIcon sx={{ mr: 1, color: 'action.active' }} />
        }}
      />

      <TextField
        fullWidth
        margin="normal"
        label="Password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        InputProps={{
          startAdornment: <LockIcon sx={{ mr: 1, color: 'action.active' }} />
        }}
      />

      {showMfa && (
        <TextField
          fullWidth
          margin="normal"
          label="MFA Code"
          value={mfaCode}
          onChange={(e) => setMfaCode(e.target.value)}
          required
        />
      )}

      <Button
        type="submit"
        fullWidth
        variant="contained"
        disabled={isLoading || !email || !password || (showMfa && !mfaCode)}
        sx={{ mt: 3, mb: 2, py: 1.5 }}
      >
        {isLoading ? (
          <CircularProgress size={24} color="inherit" />
        ) : (
          'Sign In'
        )}
      </Button>

      <Grid container>
        <Grid item xs>
          <Link href="/forgot-password" variant="body2">
            Forgot password?
          </Link>
        </Grid>
        <Grid item>
          <Link href="/register" variant="body2">
            Don't have an account? Sign Up
          </Link>
        </Grid>
      </Grid>
    </Box>
  );
};

export default LoginForm;