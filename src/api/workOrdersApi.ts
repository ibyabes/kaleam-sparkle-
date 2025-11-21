import apiClient from './apiClient';
import {
  WorkOrder,
  CreateWorkOrderDto,
  UpdateWorkOrderDto,
  AddServiceDto,
  ChangeStatusDto,
  WorkOrderItem,
  WorkOrderHistory,
} from '@/types';
import { WorkOrderStatus } from '@/types';

export const workOrdersApi = {
  async getAll(): Promise<WorkOrder[]> {
    try {
      const { data } = await apiClient.get<WorkOrder[]>('/work-orders');
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error('Error fetching work orders:', error);
      return [];
    }
  },

  async getById(id: string): Promise<WorkOrder> {
    try {
      const { data } = await apiClient.get<WorkOrder>(`/work-orders/${id}`);
      if (!data) {
        throw new Error('Work order not found');
      }
      return data;
    } catch (error) {
      console.error('Error fetching work order:', error);
      throw error;
    }
  },

  async create(workOrder: CreateWorkOrderDto): Promise<WorkOrder> {
    const { data } = await apiClient.post<WorkOrder>('/work-orders', workOrder);
    return data;
  },

  async update(id: string, workOrder: UpdateWorkOrderDto): Promise<WorkOrder> {
    const { data } = await apiClient.patch<WorkOrder>(`/work-orders/${id}`, workOrder);
    return data;
  },

  async addService(id: string, service: AddServiceDto): Promise<WorkOrderItem> {
    const { data } = await apiClient.post<WorkOrderItem>(`/work-orders/${id}/services`, service);
    return data;
  },

  async changeStatus(id: string, status: WorkOrderStatus): Promise<WorkOrder> {
    const { data } = await apiClient.post<WorkOrder>(`/work-orders/${id}/status`, { status });
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/work-orders/${id}`);
  },

  async getHistory(id: string): Promise<WorkOrderHistory[]> {
    const { data } = await apiClient.get<WorkOrderHistory[]>(`/work-orders/${id}/history`);
    return Array.isArray(data) ? data : [];
  },
};

