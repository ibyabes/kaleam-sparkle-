import apiClient from './apiClient';
import { Service, CreateServiceDto, UpdateServiceDto } from '@/types';

export const servicesApi = {
  async getAll(): Promise<Service[]> {
    const { data } = await apiClient.get<Service[]>('/services');
    return data;
  },

  async getById(id: string): Promise<Service> {
    const { data } = await apiClient.get<Service>(`/services/${id}`);
    return data;
  },

  async create(service: CreateServiceDto): Promise<Service> {
    const { data } = await apiClient.post<Service>('/services', service);
    return data;
  },

  async update(id: string, service: UpdateServiceDto): Promise<Service> {
    const { data } = await apiClient.patch<Service>(`/services/${id}`, service);
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/services/${id}`);
  },
};

