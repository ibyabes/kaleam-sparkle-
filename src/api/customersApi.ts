import apiClient from './apiClient';
import { Customer, CreateCustomerDto, UpdateCustomerDto } from '@/types';

export const customersApi = {
  async getAll(): Promise<Customer[]> {
    const { data } = await apiClient.get<Customer[]>('/customers');
    return data;
  },

  async getById(id: string): Promise<Customer> {
    const { data } = await apiClient.get<Customer>(`/customers/${id}`);
    return data;
  },

  async create(customer: CreateCustomerDto): Promise<Customer> {
    const { data } = await apiClient.post<Customer>('/customers', customer);
    return data;
  },

  async update(id: string, customer: UpdateCustomerDto): Promise<Customer> {
    const { data } = await apiClient.patch<Customer>(`/customers/${id}`, customer);
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/customers/${id}`);
  },
};

