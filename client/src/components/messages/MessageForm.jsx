import { useState } from 'react';
import { Button, Box, TextField, Typography } from '@mui/material';
import api from '../../utils/api';

const MessageForm = ({ onMessageSent }) => {
  const [content, setContent] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [ttl, setTtl] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!content || !recipientId) {
      setError('Recipient and message are required');
      return;
    }

    try {
      setSending(true);
      const response = await api.post('/messages', {
        recipientId,
        content,
        ttl: ttl || undefined
      });
      
      if (onMessageSent) {
        onMessageSent(response.data);
      }
      
      setContent('');
      setRecipientId('');
      setTtl('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <Box sx={{ p: 3, border: '1px solid #eee', borderRadius: 2 }}>
      <Typography variant="h6" gutterBottom>
        New Message
      </Typography>
      
      {error && (
        <Typography color="error" sx={{ mb: 2 }}>
          {error}
        </Typography>
      )}
      
      <TextField
        label="Recipient ID"
        fullWidth
        margin="normal"
        value={recipientId}
        onChange={(e) => setRecipientId(e.target.value)}
        required
      />
      
      <TextField
        label="Message"
        fullWidth
        multiline
        rows={4}
        margin="normal"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        required
      />
      
      <TextField
        label="TTL (seconds, optional)"
        type="number"
        fullWidth
        margin="normal"
        value={ttl}
        onChange={(e) => setTtl(e.target.value)}
      />
      
      <Button
        type="submit"
        variant="contained"
        onClick={handleSubmit}
        disabled={sending || !content || !recipientId}
        sx={{ mt: 2 }}
      >
        {sending ? 'Sending...' : 'Send Message'}
      </Button>
    </Box>
  );
};

export default MessageForm;