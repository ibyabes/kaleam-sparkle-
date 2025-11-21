import apiClient from './apiClient';
import { Invoice, CreateInvoiceDto, UpdateInvoiceDto, Payment } from '@/types';
import { InvoiceStatus } from '@/types';

export const invoicesApi = {
  async getAll(): Promise<Invoice[]> {
    const { data } = await apiClient.get<Invoice[]>('/invoices');
    return data;
  },

  async getById(id: string): Promise<Invoice> {
    const { data } = await apiClient.get<Invoice>(`/invoices/${id}`);
    return data;
  },

  async create(invoice: CreateInvoiceDto): Promise<Invoice> {
    const { data } = await apiClient.post<Invoice>('/invoices', invoice);
    return data;
  },

  async update(id: string, invoice: UpdateInvoiceDto): Promise<Invoice> {
    const { data } = await apiClient.patch<Invoice>(`/invoices/${id}`, invoice);
    return data;
  },

  async changeStatus(id: string, status: InvoiceStatus): Promise<Invoice> {
    const { data } = await apiClient.post<Invoice>(`/invoices/${id}/status`, { status });
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/invoices/${id}`);
  },

  async getPayments(invoiceId: string): Promise<Payment[]> {
    const { data } = await apiClient.get<Payment[]>(`/invoices/${invoiceId}/payments`);
    return data;
  },
};

