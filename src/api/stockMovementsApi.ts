import apiClient from './apiClient';

export enum StockMovementType {
  RECEIPT = 'receipt',
  ISSUE = 'issue',
  TRANSFER = 'transfer',
  ADJUSTMENT = 'adjustment',
  RETURN = 'return',
}

export enum StockMovementStatus {
  DRAFT = 'draft',
  POSTED = 'posted',
  CANCELLED = 'cancelled',
}

export interface StockMovementItem {
  id: string;
  movementId: string;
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
  quantity: number;
  unitCost: number;
  totalCost: number;
  notes?: string | null;
  createdAt: string;
}

export interface StockMovement {
  id: string;
  organizationId: string;
  movementNumber: string;
  type: StockMovementType;
  status: StockMovementStatus;
  warehouseId: string;
  warehouse: {
    id: string;
    name: string;
  };
  toWarehouseId?: string | null;
  toWarehouse?: {
    id: string;
    name: string;
  } | null;
  movementDate: string;
  reference?: string | null;
  workOrderId?: string | null;
  workOrder?: {
    id: string;
    workOrderNumber: string;
  } | null;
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
  items: StockMovementItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateStockMovementItemDto {
  itemId: string;
  quantity: number;
  unitCost?: number;
  notes?: string | null;
}

export interface CreateStockMovementDto {
  type: StockMovementType;
  warehouseId: string;
  toWarehouseId?: string | null;
  movementDate: string;
  reference?: string | null;
  workOrderId?: string | null;
  notes?: string | null;
  items: CreateStockMovementItemDto[];
}

export interface UpdateStockMovementDto extends Partial<CreateStockMovementDto> {
  status?: StockMovementStatus;
  approvedById?: string | null;
}

export const stockMovementsApi = {
  async getAll(): Promise<StockMovement[]> {
    const { data } = await apiClient.get<StockMovement[]>('/stock-movements');
    return Array.isArray(data) ? data : [];
  },

  async getById(id: string): Promise<StockMovement> {
    const { data } = await apiClient.get<StockMovement>(`/stock-movements/${id}`);
    return data;
  },

  async create(movement: CreateStockMovementDto): Promise<StockMovement> {
    const { data } = await apiClient.post<StockMovement>('/stock-movements', movement);
    return data;
  },

  async update(id: string, movement: UpdateStockMovementDto): Promise<StockMovement> {
    const { data } = await apiClient.patch<StockMovement>(`/stock-movements/${id}`, movement);
    return data;
  },

  async post(id: string): Promise<StockMovement> {
    const { data } = await apiClient.post<StockMovement>(`/stock-movements/${id}/post`, {});
    return data;
  },

  async cancel(id: string): Promise<StockMovement> {
    const { data } = await apiClient.post<StockMovement>(`/stock-movements/${id}/cancel`, {});
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/stock-movements/${id}`);
  },
};

