import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const response = await api.get('/auth/me');
        setUser(response.data);
      } catch (error) {
        console.error('Auth check error:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('encryptedPrivateKey');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email, password, mfaCode) => {
    try {
      const response = await api.post('/auth/login', {
        email,
        password,
        mfaToken: mfaCode
      });
  
      const { token, user, encryptedPrivateKey } = response.data;

localStorage.setItem('token', token);
if (encryptedPrivateKey) {
  localStorage.setItem('encryptedPrivateKey', JSON.stringify(encryptedPrivateKey));
} else {
  console.warn('⚠️ Nuk u mor encryptedPrivateKey nga backend');
}
      localStorage.setItem('privateKeyPassword', password); // opsionale, për decrypt
  
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser(user);
      navigate('/dashboard');
  
      return { success: true };
    } catch (error) {
      console.error('Login error object:', error);
      console.log('Full error response:', error.response);
  
      const message = error.response?.data?.error || error.message || 'Login failed';
  
      if (message.toLowerCase().includes('mfa')) {
        return { success: false, error: message, mfaRequired: true };
      }
  
      return { success: false, error: message };
    }
  };
  const register = async (username, email, password) => {
    try {
      const response = await api.post('/auth/register', {
        username,
        email,
        password
      });

      const { token, user, encryptedPrivateKey } = response.data;

      localStorage.setItem('token', token);
      if (encryptedPrivateKey) {
        localStorage.setItem('encryptedPrivateKey', encryptedPrivateKey);
      }

      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser(user);
      navigate('/dashboard');

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || 'Registration failed'
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('encryptedPrivateKey');
    setUser(null);
    navigate('/login');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);