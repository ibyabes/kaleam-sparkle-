import apiClient from './apiClient';
import { ServiceGroup, CreateServiceGroupDto, UpdateServiceGroupDto } from '@/types';

export const serviceGroupsApi = {
  async getAll(): Promise<ServiceGroup[]> {
    const { data } = await apiClient.get<ServiceGroup[]>('/service-groups');
    return data;
  },

  async getById(id: string): Promise<ServiceGroup> {
    const { data } = await apiClient.get<ServiceGroup>(`/service-groups/${id}`);
    return data;
  },

  async create(group: CreateServiceGroupDto): Promise<ServiceGroup> {
    const { data } = await apiClient.post<ServiceGroup>('/service-groups', group);
    return data;
  },

  async update(id: string, group: UpdateServiceGroupDto): Promise<ServiceGroup> {
    const { data } = await apiClient.patch<ServiceGroup>(`/service-groups/${id}`, group);
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/service-groups/${id}`);
  },
};

