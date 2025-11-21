import apiClient from './apiClient';
import { Organization, CreateOrganizationDto, UpdateOrganizationDto } from '@/types';

export const organizationsApi = {
  async getAll(): Promise<Organization[]> {
    const { data } = await apiClient.get<Organization[]>('/organizations');
    return data;
  },

  async getById(id: string): Promise<Organization> {
    const { data } = await apiClient.get<Organization>(`/organizations/${id}`);
    return data;
  },

  async getMyOrganization(): Promise<Organization> {
    const { data } = await apiClient.get<Organization>('/organizations/me');
    return data;
  },

  async create(organization: CreateOrganizationDto): Promise<Organization> {
    const { data } = await apiClient.post<Organization>('/organizations', organization);
    return data;
  },

  async update(id: string, organization: UpdateOrganizationDto): Promise<Organization> {
    const { data } = await apiClient.patch<Organization>(`/organizations/${id}`, organization);
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/organizations/${id}`);
  },

  async uploadLogo(id: string, file: File): Promise<Organization> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post<Organization>(`/organizations/${id}/logo`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data;
  },
};

