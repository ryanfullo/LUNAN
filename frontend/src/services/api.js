
import axios from 'axios';

const API = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach the saved token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Handle expired or invalid tokens
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const hadToken = Boolean(localStorage.getItem('token'));

    const isAuthForm =
      url.includes('/auth/login') ||
      url.includes('/auth/register');

    if (status === 401 && hadToken && !isAuthForm) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      sessionStorage.removeItem('tuklas-intro-done');

      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export default API;
