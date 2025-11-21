import apiClient from './apiClient';
import { User } from '@/types';

export interface UpdateUserDto {
  fullName?: string;
  email?: string;
  role?: string;
  organizationId?: string | null;
  isActive?: boolean;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export const usersApi = {
  async getAll(organizationId?: string): Promise<User[]> {
    const params = organizationId ? { organizationId } : {};
    const { data } = await apiClient.get<User[]>('/users', { params });
    return data;
  },

  async getById(id: string): Promise<User> {
    const { data } = await apiClient.get<User>(`/users/${id}`);
    return data;
  },

  async update(id: string, user: UpdateUserDto): Promise<User> {
    const { data } = await apiClient.patch<User>(`/users/${id}`, user);
    return data;
  },

  async changePassword(id: string, passwords: ChangePasswordDto): Promise<void> {
    await apiClient.patch(`/users/${id}/change-password`, passwords);
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/users/${id}`);
  },
};

