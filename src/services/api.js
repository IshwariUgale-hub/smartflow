import axios from 'axios';
import { auth, isFirebaseConfigured } from '../firebase/firebase';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach Firebase ID token automatically on every request in Firebase Mode
api.interceptors.request.use(
  async (config) => {
    if (isFirebaseConfigured && auth?.currentUser) {
      const token = await auth.currentUser.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'An unexpected server error occurred.';
    const errors = error?.response?.data?.errors || [];
    const customError = new Error(message);
    customError.status = error?.response?.status;
    customError.errors = errors;
    return Promise.reject(customError);
  }
);

export default api;
