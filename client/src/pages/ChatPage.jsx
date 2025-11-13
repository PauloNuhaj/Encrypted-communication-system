import { useState, useRef } from 'react';
import {
  Box, Typography, Paper,
  TextField, IconButton, InputAdornment
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import UserList from '../components/users/UserList';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import {
  importPrivateKey,
  importPublicKey,
  decryptMessageAES,
  decryptPrivateKeyBlob,
  pemPublicKeyToJwk
} from '../utils/cryptoUtils';

const ChatPage = () => {
  const { user } = useAuth();
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const privKeyRef = useRef(null);
  const pubKeyRef = useRef(null);

  const handleSelectUser = async (peer) => {
    try {
      const encrypted = JSON.parse(localStorage.getItem('encryptedPrivateKey') || '{}');
      const pwd = localStorage.getItem('privateKeyPassword');
      if (!encrypted || !pwd) return alert('Missing private key or password.');

      const privateJwk = await decryptPrivateKeyBlob(encrypted, pwd);
      if (!privateJwk) throw new Error('Failed to decrypt private key');

      privKeyRef.current = await importPrivateKey(privateJwk);
      console.log('✅ Private key imported');

      if (!peer.publicKey) return alert('Peer has no public key.');
      const peerJwk = await pemPublicKeyToJwk(peer.publicKey);
      pubKeyRef.current = await importPublicKey(peerJwk);
      console.log("🧪 peerPublicKey.algorithm:", pubKeyRef.current.algorithm);
      console.log('✅ Peer public key imported:', peerJwk);

      setSelectedUser(peer);
      fetchMessages(peer._id);
    } catch (err) {
      console.error('❌ Error selecting user:', err);
      alert('Something went wrong selecting the user.');
    }
  };

  const fetchMessages = async (peerId) => {
    try {
      const res = await api.get(`/messages/with/${peerId}`);
      const clear = await Promise.all(res.data.map(async m => {
        if (m.sender === user.id) return m;

        try {
          const aesKeyBuffer = await window.crypto.subtle.decrypt(
            { name: "RSA-OAEP" },
            privKeyRef.current,
            Uint8Array.from(atob(m.encryptedAesKey), c => c.charCodeAt(0))
          );

          const aesKey = await window.crypto.subtle.importKey(
            "raw",
            aesKeyBuffer,
            { name: "AES-GCM" },
            false,
            ["decrypt"]
          );

          const parsed = JSON.parse(m.encryptedContent);
          const text = await decryptMessageAES(parsed, aesKey);
          return { ...m, content: text };
        } catch (err) {
          console.error('❌ Decryption failed for message:', m, err);
          return { ...m, content: '[Decryption failed]' };
        }
      }));

      setMessages(clear);
    } catch (e) {
      console.error('❌ Fetching messages error:', e);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedUser) return;
  
    try {
      const aesKey = await window.crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"]
      );
  
      const iv = window.crypto.getRandomValues(new Uint8Array(12));
     
      const encoded = new TextEncoder().encode(newMessage);
      const cipherBuffer = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        aesKey,
        encoded
      );
  
  
      const encryptedContentObj = {
        iv: Array.from(iv).map(b => b.toString(16).padStart(2, "0")).join(""),
        content: Array.from(new Uint8Array(cipherBuffer)).map(b => b.toString(16).padStart(2, "0")).join("")
      };

     
  
      const exportedAesKey = await window.crypto.subtle.exportKey("raw", aesKey);
      const encryptedAesKeyBuffer = await window.crypto.subtle.encrypt(
        { name: "RSA-OAEP" },
        pubKeyRef.current,
        exportedAesKey
      );
      const encryptedAesKey = btoa(String.fromCharCode(...new Uint8Array(encryptedAesKeyBuffer)));
  
      // ✅ Dergo në backend me encryptedContent si string
      await api.post('/messages', {
        recipientId: selectedUser._id,
        encryptedContent: JSON.stringify(encryptedContentObj),
        encryptedAesKey,
        ttl: 3600
      });
  
      // Shto në mesazhet lokale për UI
      setMessages(prev => [
        ...prev,
        {
          _id: Date.now().toString(),
          content: newMessage,
          sender: user._id,
          createdAt: new Date().toISOString()
        }
      ]);
      setNewMessage('');
    } catch (error) {
      console.error("❌ Sending message error:", error);
    }
  };
  return (
    <Box display="flex" height="100vh">
      <Box sx={{ width: 300, borderRight: 1, borderColor: 'divider' }}>
        <UserList mode="select" onUserSelect={handleSelectUser} />
      </Box>
      <Box flex={1} display="flex" flexDirection="column">
        {selectedUser ? (
          <>
            <Box p={2} borderBottom={1} borderColor="divider">
              <Typography variant="h6">Chat with {selectedUser.username}</Typography>
            </Box>
            <Box flex={1} p={2} overflow="auto" display="flex" flexDirection="column">
              {messages.map(m => (
                <Paper key={m._id || m.createdAt} sx={{
                  p: 1, mb: 1, maxWidth: '60%',
                  alignSelf: m.sender === user.id ? 'flex-end' : 'flex-start',
                  bgcolor: m.sender === user.id ? 'success.light' : 'grey.200'
                }}>
                  <Typography>{m.content}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}
                  </Typography>
                </Paper>
              ))}
            </Box>
            <Box p={2} borderTop={1} borderColor="divider">
              <TextField
                fullWidth
                placeholder="Type a message…"
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={handleSendMessage}>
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
            <Typography>Select a user to chat</Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default ChatPage;