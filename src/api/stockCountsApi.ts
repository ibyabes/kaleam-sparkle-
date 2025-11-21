import apiClient from './apiClient';

export enum StockCountStatus {
  DRAFT = 'draft',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export interface StockCountItem {
  id: string;
  stockCountId: string;
  itemId: string;
  item: {
    id: string;
    name: string;
    itemCode: string;
    unitOfMeasure: {
      name: string;
      abbreviation?: string | null;
    };
  };
  systemQuantity: number;
  countedQuantity: number;
  variance: number;
  notes?: string | null;
  createdAt: string;
}

export interface StockCount {
  id: string;
  organizationId: string;
  countNumber: string;
  warehouseId: string;
  warehouse: {
    id: string;
    name: string;
  };
  status: StockCountStatus;
  countDate: string;
  createdById: string;
  createdBy: {
    id: string;
    fullName: string;
  };
  approvedById?: string | null;
  approvedBy?: {
    id: string;
    fullName: string;
  } | null;
  approvedAt?: string | null;
  notes?: string | null;
  items: StockCountItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateStockCountItemDto {
  itemId: string;
  countedQuantity: number;
  notes?: string | null;
}

export interface CreateStockCountDto {
  warehouseId: string;
  countDate: string;
  notes?: string | null;
  items: CreateStockCountItemDto[];
}

export interface UpdateStockCountDto extends Partial<CreateStockCountDto> {
  status?: StockCountStatus;
  approvedById?: string | null;
}

export const stockCountsApi = {
  async getAll(): Promise<StockCount[]> {
    const { data } = await apiClient.get<StockCount[]>('/stock-counts');
    return Array.isArray(data) ? data : [];
  },

  async getById(id: string): Promise<StockCount> {
    const { data } = await apiClient.get<StockCount>(`/stock-counts/${id}`);
    return data;
  },

  async create(count: CreateStockCountDto): Promise<StockCount> {
    const { data } = await apiClient.post<StockCount>('/stock-counts', count);
    return data;
  },

  async update(id: string, count: UpdateStockCountDto): Promise<StockCount> {
    const { data } = await apiClient.patch<StockCount>(`/stock-counts/${id}`, count);
    return data;
  },

  async complete(id: string): Promise<StockCount> {
    const { data } = await apiClient.post<StockCount>(`/stock-counts/${id}/complete`, {});
    return data;
  },

  async cancel(id: string): Promise<StockCount> {
    const { data } = await apiClient.post<StockCount>(`/stock-counts/${id}/cancel`, {});
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/stock-counts/${id}`);
  },
};

