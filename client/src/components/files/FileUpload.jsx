import { useState } from 'react';
import { Button, Box, Typography, LinearProgress } from '@mui/material';
import api from '../../utils/api';

const FileUpload = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [recipientId, setRecipientId] = useState('');
  const [ttl, setTtl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!file || !recipientId) {
      setError('File and recipient are required');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('recipientId', recipientId);
    if (ttl) formData.append('ttl', ttl);

    try {
      setUploading(true);
      const response = await api.post('/files/upload', formData, {
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setProgress(percentCompleted);
        }
      });
      
      if (onUploadSuccess) {
        onUploadSuccess(response.data);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <Box sx={{ p: 3, border: '1px dashed grey', borderRadius: 2 }}>
      <Typography variant="h6" gutterBottom>
        Upload File
      </Typography>
      
      {error && (
        <Typography color="error" sx={{ mb: 2 }}>
          {error}
        </Typography>
      )}
      
      <input
        type="file"
        onChange={handleFileChange}
        style={{ display: 'none' }}
        id="file-upload"
      />
      <label htmlFor="file-upload">
        <Button variant="contained" component="span" sx={{ mb: 2 }}>
          Choose File
        </Button>
      </label>
      
      {file && (
        <Typography sx={{ mb: 2 }}>
          Selected file: {file.name} ({(file.size / 1024).toFixed(2)} KB)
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
        label="TTL (seconds, optional)"
        type="number"
        fullWidth
        margin="normal"
        value={ttl}
        onChange={(e) => setTtl(e.target.value)}
      />
      
      {uploading && (
        <Box sx={{ mt: 2 }}>
          <LinearProgress variant="determinate" value={progress} />
          <Typography align="center">{progress}%</Typography>
        </Box>
      )}
      
      <Button
        type="submit"
        variant="contained"
        onClick={handleSubmit}
        disabled={uploading || !file || !recipientId}
        sx={{ mt: 2 }}
      >
        {uploading ? 'Uploading...' : 'Upload'}
      </Button>
    </Box>
  );
};

export default FileUpload;