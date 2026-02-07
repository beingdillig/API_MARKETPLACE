import axios from 'axios';
import { API_BASE_URL } from '../config/api';
import { useAuthStore } from '../store/authStore';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach the access token from the auth store
apiClient.interceptors.request.use(
  (config) => {
    const { tokens } = useAuthStore.getState(); // Get current state from Zustand store
    if (tokens?.access_token) {
      config.headers.Authorization = `Bearer ${tokens.access_token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for global error handling (optional)
// This can be expanded to handle refresh tokens, logout on 401, etc.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Example: if (error.response?.status === 401) {
    //   // Handle unauthorized access, e.g., redirect to login or refresh token
    //   // useAuthStore.getState().logout(); // Assuming a logout function exists in the store
    // }
    return Promise.reject(error);
  }
);

export { apiClient };
