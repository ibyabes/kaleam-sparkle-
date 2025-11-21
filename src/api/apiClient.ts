import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { ApiError } from '@/types';

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - attach token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('auth_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError<ApiError>) => {
    if (error.response) {
      const { status, data } = error.response;

      // Handle 401 Unauthorized - clear token and redirect to login
      if (status === 401) {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        localStorage.removeItem('auth_organizationId');
        window.location.href = '/auth';
      }

      // Handle 403 Forbidden
      if (status === 403) {
        console.error('Forbidden:', data?.message || 'Access denied');
      }

      // Handle 500 Server Error
      if (status === 500) {
        console.error('Server Error:', data?.message || 'Internal server error');
      }

      // Return error with message
      return Promise.reject({
        message: data?.message || error.message,
        error: data?.error || 'Unknown error',
        statusCode: status,
      } as ApiError);
    }

    // Network error
    if (error.request) {
      return Promise.reject({
        message: 'Network error. Please check your connection.',
        error: 'Network Error',
        statusCode: 0,
      } as ApiError);
    }

    return Promise.reject(error);
  }
);

export default apiClient;

