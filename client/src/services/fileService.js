import api from '../utils/api';

export const uploadFile = async (file, recipientId, ttl, onProgress) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('recipientId', recipientId);
  if (ttl) formData.append('ttl', ttl);

  const response = await api.post('/files/upload', formData, {
    onUploadProgress: (progressEvent) => {
      if (onProgress) {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        onProgress(percentCompleted);
      }
    }
  });
  return response.data;
};

export const getFiles = async () => {
  const response = await api.get('/files');
  return response.data;
};

export const downloadFile = async (fileId, password) => {
  const response = await api.get(`/files/${fileId}`, {
    responseType: 'blob',
    data: { password }
  });
  return response.data;
};

export const deleteFile = async (fileId) => {
  const response = await api.delete(`/files/${fileId}`);
  return response.data;
};