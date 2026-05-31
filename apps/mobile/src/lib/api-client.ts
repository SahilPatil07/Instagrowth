import axios from 'axios';
import { Platform } from 'react-native';
import { useAuthStore } from '../stores/auth-store';

// Maps host URL depending on emulator environment (Android vs iOS)
const getBaseUrl = () => {
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000/api'; // Android Emulator mapping
  }
  return 'http://localhost:3000/api'; // iOS Simulator & Web local default
};

export const apiClient = axios.create({
  baseURL: getBaseUrl(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor to attach Authorization Header JWT token
apiClient.interceptors.request.use(
  async (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor to catch 401s and trigger clearSession
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      // Token is invalid, clear session forcing logout
      await useAuthStore.getState().clearSession();
    }
    return Promise.reject(error);
  }
);
