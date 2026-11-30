import apiClient from './api';

export const getReadings = async (page = 1, limit = 10) => {
  const response = await apiClient.get('/readings', { params: { page, limit } });
  return response.data;
};

export const createReading = async (readingData) => {
  const response = await apiClient.post('/readings', readingData);
  return response.data;
};

export const updateReading = async (id, readingData) => {
  const response = await apiClient.put(`/readings/${id}`, readingData);
  return response.data;
};

export const deleteReading = async (id) => {
  const response = await apiClient.delete(`/readings/${id}`);
  return response.data;
};