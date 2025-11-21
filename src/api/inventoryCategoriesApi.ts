import apiClient from './apiClient';

export interface InventoryCategory {
  id: string;
  organizationId: string;
  parentId?: string | null;
  parent?: InventoryCategory | null;
  children?: InventoryCategory[];
  name: string;
  nameAr?: string | null;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateInventoryCategoryDto {
  name: string;
  nameAr?: string | null;
  description?: string | null;
  parentId?: string | null;
}

export interface UpdateInventoryCategoryDto extends Partial<CreateInventoryCategoryDto> {
  isActive?: boolean;
}

export const inventoryCategoriesApi = {
  async getAll(): Promise<InventoryCategory[]> {
    const { data } = await apiClient.get<InventoryCategory[]>('/inventory-categories');
    return Array.isArray(data) ? data : [];
  },

  async getById(id: string): Promise<InventoryCategory> {
    const { data } = await apiClient.get<InventoryCategory>(`/inventory-categories/${id}`);
    return data;
  },

  async create(category: CreateInventoryCategoryDto): Promise<InventoryCategory> {
    const { data } = await apiClient.post<InventoryCategory>('/inventory-categories', category);
    return data;
  },

  async update(id: string, category: UpdateInventoryCategoryDto): Promise<InventoryCategory> {
    const { data } = await apiClient.patch<InventoryCategory>(`/inventory-categories/${id}`, category);
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/inventory-categories/${id}`);
  },
};

