import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
});

api.interceptors.request.use((config) => {
  const { initData } = useAuthStore.getState();
  if (initData) config.headers.Authorization = `tma ${initData}`;
  return config;
});

export default api;
