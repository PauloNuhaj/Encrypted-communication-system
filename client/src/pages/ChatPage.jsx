import { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  TextField,
  IconButton,
  InputAdornment
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import UserList from '../components/users/UserList';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { decryptPrivateKey } from '../utils/cryptoUtils';

window.decryptPrivateKey = decryptPrivateKey;                  //U shtua per testim

const ChatPage = () => {
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [privateKey, setPrivateKey] = useState(null);
  const { user } = useAuth();

  const fetchMessages = async (userId) => {
    try {
      const res = await api.get(`/messages/with/${userId}`);
      setMessages(res.data);
    } catch (err) {
      console.error('Failed to load messages:', err);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedUser) return;

    try {
      const res = await api.post('/messages', {
        recipientId: selectedUser._id,
        content: newMessage
      });

      const sentMessage = {
        _id: res.data.messageId,
        sender: user.id,
        recipient: selectedUser._id,
        content: newMessage,
        createdAt: new Date().toISOString()
      };

      setMessages((prev) => [...prev, sentMessage]);
      setNewMessage('');
    } catch (err) {
      console.error('Failed to send message:', err.response ? err.response.data : err.message);
    }
  };

  const handleSelectUser = (user) => {
    const encrypted = localStorage.getItem('encryptedPrivateKey');
    if (!encrypted) {
      alert('Missing encrypted private key. Please re-login.');
      return;
    }

    const parsed = JSON.parse(encrypted);
    const password = prompt('Enter your password to decrypt your private key');
    const decryptedKey = decryptPrivateKey(parsed, password);

    if (!decryptedKey) {
      alert('Failed to decrypt your private key. Please try again.');
      return;
    }

    setPrivateKey(decryptedKey);
    setSelectedUser(user);
    setMessages([]);
    fetchMessages(user._id);
  };

  return (
    <Box display="flex" height="100vh">
      <Box sx={{ width: 300, borderRight: '1px solid #ccc' }}>
        <UserList mode="select" onUserSelect={handleSelectUser} />
      </Box>

      <Box flex={1} display="flex" flexDirection="column">
        {selectedUser ? (
          <>
            <Box p={2} sx={{ borderBottom: '1px solid #ccc' }}>
              <Typography variant="h6">
                Chat with {selectedUser.username}
              </Typography>
            </Box>

            <Box flex={1} p={2} sx={{ overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
              {messages.map((msg) => (
                <Paper
                  key={msg._id}
                  sx={{
                    p: 1.5,
                    mb: 1,
                    maxWidth: '60%',
                    alignSelf: msg.sender === user.id ? 'flex-end' : 'flex-start',
                    backgroundColor: msg.sender === user.id ? '#d1e7dd' : '#f0f0f0',
                    wordBreak: 'break-word'
                  }}
                >
                  <Typography>{msg.content}</Typography>
                  <Typography variant="caption" color="textSecondary" sx={{ mt: 0.5, display: 'block' }}>
                    {new Date(msg.createdAt).toLocaleString()}
                  </Typography>
                </Paper>
              ))}
            </Box>

            <Box p={2} sx={{ borderTop: '1px solid #ccc' }}>
              <TextField
                fullWidth
                placeholder="Type a message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={handleSendMessage} color="primary">
                        <SendIcon />
                      </IconButton>
                    </InputAdornment>
                  )
                }}
              />
            </Box>
          </>
        ) : (
          <Box flex={1} display="flex" justifyContent="center" alignItems="center">
            <Typography variant="h6">Select a user to start chatting</Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default ChatPage;