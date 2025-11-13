import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { pemPrivateKeyToJwk, encryptPrivateKeyBlob, decryptPrivateKeyBlob } from '../utils/cryptoUtils';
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
        const { data } = await api.get('/auth/me');
        setUser(data);

        if (data?.publicKey) {
          localStorage.setItem('publicKey', JSON.stringify(data.publicKey));
        }
      } catch (err) {
        console.error('Auth check error:', err);
        localStorage.removeItem('token');
        localStorage.removeItem('encryptedPrivateKey');
        localStorage.removeItem('publicKey');
        localStorage.removeItem('decryptedPrivateKey');
        sessionStorage.removeItem('privateKeyPassword');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email, password, mfaToken = '') => {
    try {
      const res = await api.post('/auth/login', {
        email,
        password,
        mfaToken,
      });

      const { token, user } = res.data;

      if (!user?.privateKey) {
        throw new Error('Missing private key in response');
      }

      const jwk = await pemPrivateKeyToJwk(user.privateKey);
      const encrypted = await encryptPrivateKeyBlob(jwk, password);

      localStorage.setItem('token', token);
      localStorage.setItem('encryptedPrivateKey', JSON.stringify(encrypted));
      sessionStorage.setItem('privateKeyPassword', password);

      const decryptedJwk = await decryptPrivateKeyBlob(encrypted, password);
      localStorage.setItem('decryptedPrivateKey', JSON.stringify(decryptedJwk));

      if (user?.publicKey) {
        localStorage.setItem('publicKey', JSON.stringify(user.publicKey));
      }

      setUser(user);
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;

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
    localStorage.removeItem('publicKey');
    localStorage.removeItem('decryptedPrivateKey');
    localStorage.removeItem('lastSelectedUser');
    localStorage.removeItem('selectedUserId');
    sessionStorage.removeItem('privateKeyPassword');
    navigate('/login');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);