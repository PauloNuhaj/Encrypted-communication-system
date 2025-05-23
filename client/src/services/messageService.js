import api from '../utils/api';

export const sendMessage = async (recipientId, content, ttl) => {
  const response = await api.post('/messages', { recipientId, content, ttl });
  return response.data;
};

export const getMessages = async () => {
  const response = await api.get('/messages');
  return response.data;
};

export const getMessage = async (messageId) => {
  const response = await api.get(`/messages/${messageId}`);
  return response.data;
};

export const deleteMessage = async (messageId) => {
  const response = await api.delete(`/messages/${messageId}`);
  return response.data;
};