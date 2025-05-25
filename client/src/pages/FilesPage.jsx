import { useState, useEffect } from 'react';
import { Box, Typography, Button, CircularProgress, List, ListItem, ListItemText } from '@mui/material';
import api from '../utils/api';


const FilesPage = () => {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const response = await api.get('/files');
        setFiles(response.data);
      } catch (error) {
        console.error('Failed to fetch files:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchFiles();
  }, []);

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
        My Files
      </Typography>
      
      {files.length === 0 ? (
        <Typography>No files found</Typography>
      ) : (
        <List>
          {files.map((file) => (
            <ListItem key={file._id}>
              <ListItemText
                primary={file.originalName}
                secondary={`Size: ${(file.size / 1024).toFixed(2)} KB`}
              />
              <Button variant="contained" color="primary">
                Download
              </Button>
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
};

export default FilesPage;