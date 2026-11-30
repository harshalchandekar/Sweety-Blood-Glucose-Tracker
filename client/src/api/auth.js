import apiClient from './api';

export const register = async ({ name, email, password }) => {
  const response = await apiClient.post('/auth/register', { name, email, password });
  return response.data;
};

export const login = async ({ email, password }) => {
  const response = await apiClient.post('/auth/login', { email, password });
  return response.data;
};

export const me = async () => {
  const response = await apiClient.get('/auth/me');
  return response.data;
};