import { useState, useRef, useEffect } from 'react';
import { Box, Typography, Paper, TextField, IconButton, InputAdornment, Button } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import UserList from '../components/users/UserList';
import api from '../utils/api';
import { FormControlLabel, Checkbox, MenuItem } from '@mui/material';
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
  const [file, setFile] = useState(null);
  const [selfDestruct, setSelfDestruct] = useState(false);
  const [destructTime, setDestructTime] = useState(3600);
  const privKeyRef = useRef(null);
  const pubKeyRef = useRef(null);
  const myPubKeyRef = useRef(null);

  useEffect(() => {
    const last = localStorage.getItem('lastSelectedUser');
    if (last) {
      try {
        const parsed = JSON.parse(last);
        handleSelectUser(parsed);
      } catch (e) {
        console.error('Failed to parse last selected user', e);
      }
    }
  }, []);

  const handleSelectUser = async (peer) => {
    try {
      const encrypted = JSON.parse(localStorage.getItem('encryptedPrivateKey') || '{}');
      const pwd = sessionStorage.getItem('privateKeyPassword');
      if (!encrypted || !pwd) return alert('Missing private key or password.');

      const privateJwk = await decryptPrivateKeyBlob(encrypted, pwd);
      privKeyRef.current = await importPrivateKey(privateJwk);

      if (!peer.publicKey) return alert('Peer has no public key.');
      const peerJwk = await pemPublicKeyToJwk(peer.publicKey);
      pubKeyRef.current = await importPublicKey(peerJwk);

      if (user.publicKey) {
        const myJwk = await pemPublicKeyToJwk(user.publicKey);
        myPubKeyRef.current = await importPublicKey(myJwk);
      }

      setSelectedUser(peer);
      localStorage.setItem('lastSelectedUser', JSON.stringify(peer));
      fetchMessages(peer._id);
    } catch (err) {
      console.error('❌ Error selecting user:', err);
      alert('Something went wrong selecting the user.');
    }
  };

  const fetchMessages = async (peerId) => {
    try {
      const userId = user._id || user.id;
      const res = await api.get(`/messages/with/${peerId}`);

      const clear = await Promise.all(res.data.map(async m => {
        if (m.type === 'file') return m;

        const isRecipient = m.recipient?.toString() === userId.toString();
        const encryptedKeyToUse = isRecipient ? m.encryptedAesKeyForRecipient : m.encryptedAesKeyForSender;

        if (!encryptedKeyToUse) {
          console.warn("⚠ Nuk ekziston çelësi për këtë mesazh", m);
          return { ...m, content: '[No key available for decryption]' };
        }

        if (!privKeyRef.current) {
          console.error("❌ Çelësi privat nuk është ngarkuar!");
          return { ...m, content: '[No private key loaded]' };
        }

        try {
          const aesKeyBuffer = await window.crypto.subtle.decrypt(
            { name: "RSA-OAEP" },
            privKeyRef.current,
            Uint8Array.from(atob(encryptedKeyToUse), c => c.charCodeAt(0))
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

      const encryptedAesKeyBufferRecipient = await window.crypto.subtle.encrypt(
        { name: "RSA-OAEP" },
        pubKeyRef.current,
        exportedAesKey
      );
      const encryptedAesKeyForRecipient = btoa(String.fromCharCode(...new Uint8Array(encryptedAesKeyBufferRecipient)));

      const encryptedAesKeyBufferSender = await window.crypto.subtle.encrypt(
        { name: "RSA-OAEP" },
        myPubKeyRef.current,
        exportedAesKey
      );
      const encryptedAesKeyForSender = btoa(String.fromCharCode(...new Uint8Array(encryptedAesKeyBufferSender)));

      await api.post('/messages', {
        recipientId: selectedUser._id,
        encryptedContent: JSON.stringify(encryptedContentObj),
        encryptedAesKeyForRecipient,
        encryptedAesKeyForSender,
        ttl: selfDestruct ? destructTime : null,
        type: 'text'
      });

      setNewMessage('');
      fetchMessages(selectedUser._id);
    } catch (error) {
      console.error("❌ Sending message error:", error);
    }
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleSendFile = async () => {
    if (!file || !selectedUser) return alert("Zgjidhni një skedar dhe një përdorues!");

    try {
      const aesKey = await window.crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"]
      );

      const fileBuffer = await file.arrayBuffer();
      const iv = window.crypto.getRandomValues(new Uint8Array(12));

      const encryptedData = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        aesKey,
        fileBuffer
      );

      const rawKey = await window.crypto.subtle.exportKey("raw", aesKey);
      const encryptedAESKeyBuffer = await window.crypto.subtle.encrypt(
        { name: "RSA-OAEP" },
        pubKeyRef.current,
        rawKey
      );
      const encryptedAESKey = btoa(String.fromCharCode(...new Uint8Array(encryptedAESKeyBuffer)));

      const formData = new FormData();
      formData.append("file", new Blob([encryptedData], { type: file.type }), file.name);
      formData.append("encryptedKey", encryptedAESKey);
      formData.append("iv", btoa(String.fromCharCode(...iv)));
      formData.append("receiver", selectedUser._id);

      const uploadRes = await api.post("/files/upload", formData);

      if (!uploadRes.data?.fileId) {
        alert("Ngarkimi i skedarit dështoi.");
        return;
      }

      await api.post("/messages", {
        recipientId: selectedUser._id,
        type: "file",
        fileId: uploadRes.data.fileId,
        filename: file.name,
        encryptedAesKeyForRecipient: encryptedAESKey,
        encryptedAesKeyForSender: encryptedAESKey,
        iv: btoa(String.fromCharCode(...iv))
      });

      setMessages(prev => [
        ...prev,
        {
          _id: Date.now().toString(),
          sender: user._id || user.id,
          createdAt: new Date().toISOString(),
          type: "file",
          filename: file.name,
          fileId: uploadRes.data.fileId,
        }
      ]);

      setFile(null);
      alert("Skedari u dërgua me sukses!");
    } catch (err) {
      console.error("❌ Gabim gjatë dërgimit të skedarit:", err);
      alert("Gabim gjatë dërgimit të skedarit");
    }
  };
  return (
    <Box display="flex" height="100vh">
      <Box sx={{ width: 300, borderRight: 1, borderColor: "divider" }}>
        <UserList mode="select" onUserSelect={handleSelectUser} />
      </Box>
      <Box flex={1} display="flex" flexDirection="column">
        {selectedUser ? (
          <>
            <Box p={2} borderBottom={1} borderColor="divider">
              <Typography variant="h6">Chat with {selectedUser.username}</Typography>
            </Box>

            <Box flex={1} p={2} overflow="auto" display="flex" flexDirection="column">
              {messages.map(m => {
                const userId = user._id || user.id;
                const isOwn = m.sender === userId;

                if (m.type === "file") {
                  // Shfaq buton shkarkimi për file
                  return (
                    <Paper
                      key={m._id || m.createdAt}
                      sx={{
                        p: 1,
                        mb: 1,
                        maxWidth: "60%",
                        alignSelf: isOwn ? "flex-end" : "flex-start",
                        bgcolor: isOwn ? "info.light" : "grey.300",
                      }}
                    >
                      <Typography>
                        📎 File:{" "}
                        <a href={`/api/files/download/${m.fileId}`} target="_blank" rel="noreferrer" download={m.filename}>
                          {m.filename}
                        </a>
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {m.createdAt ? new Date(m.createdAt).toLocaleString() : ""}
                      </Typography>
                    </Paper>
                  );
                }

                // Mesazh tekstual
                return (
                  <Paper
                    key={m._id || m.createdAt}
                    sx={{
                      p: 1,
                      mb: 1,
                      maxWidth: "60%",
                      alignSelf: isOwn ? "flex-end" : "flex-start",
                      bgcolor: isOwn ? "success.light" : "grey.200",
                    }}
                  >
                    <Typography>{m.content}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {m.createdAt ? new Date(m.createdAt).toLocaleString() : ""}
                    </Typography>
                  </Paper>
                );
              })}
            </Box>
            <Box p={2} display="flex" alignItems="center" gap={2}>
  <FormControlLabel
    control={
      <Checkbox
        checked={selfDestruct}
        onChange={(e) => setSelfDestruct(e.target.checked)}
      />
    }
    label="Fshirja e mesazheve"
  />
  {selfDestruct && (
    <TextField
      select
      label="Kohë vetë-shkatërrimi"
      value={destructTime}
      onChange={(e) => setDestructTime(Number(e.target.value))}
      size="small"
      sx={{ width: 150 }}
    >
      <MenuItem value={3600}>1 orë</MenuItem>
      <MenuItem value={86400}>24 orë</MenuItem>
      <MenuItem value={604800}>7 ditë</MenuItem>
    </TextField>
  )}
</Box>
            {/* Input për tekst */}
            <Box p={2} borderTop={1} borderColor="divider">
              <TextField
                fullWidth
                placeholder="Type a message…"
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSendMessage()}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={handleSendMessage}>
                        <SendIcon />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Box>
            


            {/* Input për file dhe butoni dërgo */}
            <Box p={2} borderTop={1} borderColor="divider" display="flex" alignItems="center" gap={1}>
              <input type="file" onChange={handleFileChange} />
              <Button variant="contained" onClick={handleSendFile} disabled={!file}>
                Dërgo Skedarin
              </Button>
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