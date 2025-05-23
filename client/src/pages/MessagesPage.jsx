import { useState, useEffect } from 'react';
import { Box, Typography, Button, CircularProgress, List, ListItem, ListItemText, TextField } from '@mui/material';
import api from '../utils/api';

const MessagesPage = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newMessage, setNewMessage] = useState('');
  const [recipient, setRecipient] = useState('');

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const response = await api.get('/messages');
        setMessages(response.data);
      } catch (error) {
        console.error('Failed to fetch messages:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchMessages();
  }, []);

  const handleSendMessage = async () => {
    try {
      await api.post('/messages', { recipientId: recipient, content: newMessage });
      setNewMessage('');
      setRecipient('');
      // Refresh messages
      const response = await api.get('/messages');
      setMessages(response.data);
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Messages
      </Typography>
      
      <Box sx={{ mb: 4 }}>
        <TextField
          label="Recipient ID"
          fullWidth
          margin="normal"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
        />
        <TextField
          label="New Message"
          fullWidth
          multiline
          rows={4}
          margin="normal"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
        />
        <Button
          variant="contained"
          onClick={handleSendMessage}
          sx={{ mt: 2 }}
        >
          Send Message
        </Button>
      </Box>
      
      {messages.length === 0 ? (
        <Typography>No messages found</Typography>
      ) : (
        <List>
          {messages.map((message) => (
            <ListItem key={message._id}>
              <ListItemText
                primary={message.content}
                secondary={`From: ${message.sender.username} | ${new Date(message.createdAt).toLocaleString()}`}
              />
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
};

export default MessagesPage;