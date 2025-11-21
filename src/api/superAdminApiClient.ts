import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { ApiError } from '@/types';

// Create separate axios instance for super admin
const superAdminApiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - attach super admin token
superAdminApiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('superAdminToken');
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
superAdminApiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError<ApiError>) => {
    if (error.response) {
      const { status, data } = error.response;

      // Handle 401 Unauthorized - clear token and redirect to login
      if (status === 401) {
        localStorage.removeItem('superAdminToken');
        localStorage.removeItem('superAdminUser');
        window.location.href = '/super-admin/login';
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

export default superAdminApiClient;

