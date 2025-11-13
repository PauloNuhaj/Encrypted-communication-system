import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../utils/api';
import { pemPrivateKeyToJwk, encryptPrivateKeyBlob } from '../utils/cryptoUtils';
import api from '../utils/api'; 

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Kontrollo në fillim nëse ka token valid në localStorage
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      console.log('📦 token found in localStorage:', token);

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const { data } = await api.get('/auth/me');
        setUser(data);
      } catch (err) {
        console.error('Auth check error:', err);
        localStorage.removeItem('token');
        localStorage.removeItem('encryptedPrivateKey');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Funksioni login
  const login = async (email, password, mfaToken = '') => {
    try {
      const res = await axios.post('/auth/login', {
        email,
        password,
        mfaToken,
      });

      const { token, user } = res.data;

      if (!user?.privateKey) {
        throw new Error('Missing private key in response');
      }

      // konverto PEM -> JWK -> enkripto me password
      const jwk = await pemPrivateKeyToJwk(user.privateKey);
      const encrypted = await encryptPrivateKeyBlob(jwk, password);

      localStorage.setItem('token', token);
      localStorage.setItem('encryptedPrivateKey', JSON.stringify(encrypted));

      setUser(user);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      return { success: true, token, user };
    } catch (err) {
      const response = err?.response;
      const mfaRequired = response?.data?.mfaRequired;
      const error = response?.data?.error || 'Login failed';

      return {
        success: false,
        error,
        mfaRequired: !!mfaRequired,
      };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('encryptedPrivateKey');
    navigate('/login');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);