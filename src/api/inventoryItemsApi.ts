import apiClient from './apiClient';

export interface InventoryItem {
  id: string;
  organizationId: string;
  itemCode: string;
  name: string;
  nameAr?: string | null;
  description?: string | null;
  categoryId?: string | null;
  category?: {
    id: string;
    name: string;
    nameAr?: string | null;
  } | null;
  unitOfMeasureId: string;
  unitOfMeasure: {
    id: string;
    name: string;
    abbreviation?: string | null;
  };
  barcode?: string | null;
  sku?: string | null;
  costPrice: number;
  sellingPrice?: number | null;
  reorderPoint: number;
  reorderQuantity: number;
  minStockLevel: number;
  maxStockLevel?: number | null;
  trackQuantity: boolean;
  isActive: boolean;
  isService: boolean;
  imageUrl?: string | null;
  warehouseStock?: Array<{
    warehouseId: string;
    warehouse: {
      id: string;
      name: string;
    };
    quantityOnHand: number;
    quantityReserved: number;
    quantityAvailable: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface CreateInventoryItemDto {
  name: string;
  nameAr?: string | null;
  description?: string | null;
  categoryId?: string | null;
  unitOfMeasureId: string;
  barcode?: string | null;
  sku?: string | null;
  costPrice?: number;
  sellingPrice?: number | null;
  reorderPoint?: number;
  reorderQuantity?: number;
  minStockLevel?: number;
  maxStockLevel?: number | null;
  trackQuantity?: boolean;
  isService?: boolean;
  imageUrl?: string | null;
}

export interface UpdateInventoryItemDto extends Partial<CreateInventoryItemDto> {
  isActive?: boolean;
}

export interface FilterInventoryItemsDto {
  search?: string;
  categoryId?: string;
  warehouseId?: string;
  minStockLevel?: number;
  lowStock?: boolean;
  isActive?: boolean;
  sortBy?: 'name' | 'itemCode' | 'category' | 'costPrice' | 'createdAt';
  sortOrder?: 'ASC' | 'DESC';
  page?: number;
  limit?: number;
}

export interface InventoryItemsResponse {
  items: InventoryItem[];
  total: number;
}

export const inventoryItemsApi = {
  async getAll(filters?: FilterInventoryItemsDto): Promise<InventoryItemsResponse> {
    const { data } = await apiClient.get<InventoryItemsResponse>('/inventory-items', {
      params: filters,
    });
    return data || { items: [], total: 0 };
  },

  async getById(id: string): Promise<InventoryItem> {
    const { data } = await apiClient.get<InventoryItem>(`/inventory-items/${id}`);
    return data;
  },

  async findByBarcode(barcode: string): Promise<InventoryItem> {
    const { data } = await apiClient.get<InventoryItem>(`/inventory-items/barcode/${barcode}`);
    return data;
  },

  async create(item: CreateInventoryItemDto): Promise<InventoryItem> {
    const { data } = await apiClient.post<InventoryItem>('/inventory-items', item);
    return data;
  },

  async update(id: string, item: UpdateInventoryItemDto): Promise<InventoryItem> {
    const { data } = await apiClient.patch<InventoryItem>(`/inventory-items/${id}`, item);
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/inventory-items/${id}`);
  },
};

