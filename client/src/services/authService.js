import api from '../utils/api';

export const login = async (email, password, mfaCode) => {
  try {
    const response = await api.post('/auth/login', { email, password, mfaToken: mfaCode });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Login failed';
  }
};

export const register = async (username, email, password) => {
  try {
    const response = await api.post('/auth/register', { username, email, password });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Registration failed';
  }
};

export const getCurrentUser = async () => {
  try {
    const response = await api.get('/users/me');
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Failed to fetch user data';
  }
};