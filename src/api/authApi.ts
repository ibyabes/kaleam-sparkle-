import apiClient from './apiClient';
import { LoginDto, RegisterDto, LoginResponse, User } from '@/types';

export const authApi = {
  async login(credentials: LoginDto): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', credentials);
    return data;
  },

  async register(userData: RegisterDto): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/auth/register', userData);
    return data;
  },

  async getCurrentUser(): Promise<User> {
    const { data } = await apiClient.get<User>('/auth/me');
    return data;
  },
};

