import apiClient from './api';

export const getDailyReport = async (date) => {
  const response = await apiClient.get('/reports/daily', { params: { date } });
  return response.data;
};

export const getMTDReport = async (date) => {
  const response = await apiClient.get('/reports/mtd', { params: { date } });
  return response.data;
};

export const getMonthlyReport = async () => {
  const response = await apiClient.get('/reports/monthly');
  return response.data;
};