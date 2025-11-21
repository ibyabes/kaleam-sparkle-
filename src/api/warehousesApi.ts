import apiClient from './apiClient';

export interface Warehouse {
  id: string;
  organizationId: string;
  warehouseCode: string;
  name: string;
  nameAr?: string | null;
  description?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  managerId?: string | null;
  manager?: {
    id: string;
    fullName: string;
  } | null;
  isActive: boolean;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWarehouseDto {
  name: string;
  nameAr?: string | null;
  description?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  managerId?: string | null;
  isDefault?: boolean;
}

export interface UpdateWarehouseDto extends Partial<CreateWarehouseDto> {
  isActive?: boolean;
}

export const warehousesApi = {
  async getAll(): Promise<Warehouse[]> {
    const { data } = await apiClient.get<Warehouse[]>('/warehouses');
    return Array.isArray(data) ? data : [];
  },

  async getById(id: string): Promise<Warehouse> {
    const { data } = await apiClient.get<Warehouse>(`/warehouses/${id}`);
    return data;
  },

  async create(warehouse: CreateWarehouseDto): Promise<Warehouse> {
    const { data } = await apiClient.post<Warehouse>('/warehouses', warehouse);
    return data;
  },

  async update(id: string, warehouse: UpdateWarehouseDto): Promise<Warehouse> {
    const { data } = await apiClient.patch<Warehouse>(`/warehouses/${id}`, warehouse);
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/warehouses/${id}`);
  },
};

