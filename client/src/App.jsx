import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/layout/Navbar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import FilesPage from './pages/FilesPage';
import MessagesPage from './pages/MessagesPage';
import UsersPage from './pages/UsersPage';
import ChatPage from './pages/ChatPage'; // 🆕 import ChatPage
import PrivateRoute from './components/common/PrivateRoute';
import { Box } from '@mui/material';

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Rrugët publike */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Rruga e mbrojtur me navbar dhe layout */}
        <Route
          path="*"
          element={
            <PrivateRoute>
              <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                <Navbar />
                <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
                  <Routes>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/files" element={<FilesPage />} />
                    <Route path="/messages" element={<MessagesPage />} />
                    <Route path="/users" element={<UsersPage />} />
                    <Route path="/chat" element={<ChatPage />} /> {/* 🆕 shtuar këtu */}
                  </Routes>
                </Box>
              </Box>
            </PrivateRoute>
          }
        />
      </Routes>
    </AuthProvider>
  );
}

export default App;