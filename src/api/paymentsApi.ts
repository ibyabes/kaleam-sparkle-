import apiClient from './apiClient';
import { Payment, CreatePaymentDto, UpdatePaymentDto } from '@/types';
import { PaymentMethod } from '@/types';

export interface PaymentFilters {
  invoiceId?: string;
  method?: PaymentMethod;
  dateFrom?: string;
  dateTo?: string;
}

export const paymentsApi = {
  async getAll(filters?: PaymentFilters): Promise<Payment[]> {
    const { data } = await apiClient.get<Payment[]>('/payments', { params: filters });
    return data;
  },

  async getById(id: string): Promise<Payment> {
    const { data } = await apiClient.get<Payment>(`/payments/${id}`);
    return data;
  },

  async create(payment: CreatePaymentDto): Promise<{ payment: Payment; invoice: any }> {
    const { data } = await apiClient.post<{ payment: Payment; invoice: any }>('/payments', payment);
    return data;
  },

  async update(id: string, payment: UpdatePaymentDto): Promise<Payment> {
    const { data } = await apiClient.patch<Payment>(`/payments/${id}`, payment);
    return data;
  },

  async reverse(id: string): Promise<{ payment: Payment; invoice: any }> {
    const { data } = await apiClient.delete<{ payment: Payment; invoice: any }>(`/payments/${id}`);
    return data;
  },
};

