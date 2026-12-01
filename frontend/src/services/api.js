import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach the saved token to every request, if there is one
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the token is expired or invalid, log out and go back to the login page
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const hadToken = Boolean(localStorage.getItem('token'));

    // Wrong password on the login/register form also returns 401,
    // so skip those requests. Only react if we were actually logged in.
    const isAuthForm = url.includes('/auth/login') || url.includes('/auth/register');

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