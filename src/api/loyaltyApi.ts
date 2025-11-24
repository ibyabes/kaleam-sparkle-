import apiClient from './apiClient';
import {
  LoyaltyProgram,
  LoyaltyCard,
  LoyaltyTransaction,
  CreateLoyaltyProgramDto,
  UpdateLoyaltyProgramDto,
  CreateLoyaltyCardDto,
  UpdateLoyaltyCardDto,
  WorkOrder,
} from '@/types';
import { LoyaltyCardStatus } from '@/types';

export interface LoyaltyCardFilters {
  customerId?: string;
  vehicleId?: string;
  programId?: string;
  status?: LoyaltyCardStatus;
}

export const loyaltyApi = {
  // Programs
  async getAllPrograms(): Promise<LoyaltyProgram[]> {
    const { data } = await apiClient.get<LoyaltyProgram[]>('/loyalty/programs');
    return data;
  },

  async getProgramById(id: string): Promise<LoyaltyProgram> {
    const { data } = await apiClient.get<LoyaltyProgram>(`/loyalty/programs/${id}`);
    return data;
  },

  async createProgram(program: CreateLoyaltyProgramDto): Promise<LoyaltyProgram> {
    const { data } = await apiClient.post<LoyaltyProgram>('/loyalty/programs', program);
    return data;
  },

  async updateProgram(id: string, program: UpdateLoyaltyProgramDto): Promise<LoyaltyProgram> {
    const { data } = await apiClient.patch<LoyaltyProgram>(`/loyalty/programs/${id}`, program);
    return data;
  },

  async deleteProgram(id: string): Promise<void> {
    await apiClient.delete(`/loyalty/programs/${id}`);
  },

  // Cards
  async getAllCards(filters?: LoyaltyCardFilters): Promise<LoyaltyCard[]> {
    const { data } = await apiClient.get<LoyaltyCard[]>('/loyalty/cards', { params: filters });
    return data;
  },

  async getCardById(id: string): Promise<LoyaltyCard> {
    const { data } = await apiClient.get<LoyaltyCard>(`/loyalty/cards/${id}`);
    return data;
  },

  async getCustomerCards(customerId: string): Promise<LoyaltyCard[]> {
    const { data } = await apiClient.get<LoyaltyCard[]>(`/loyalty/customers/${customerId}/cards`);
    return data;
  },

  async createCard(card: CreateLoyaltyCardDto): Promise<LoyaltyCard> {
    const { data } = await apiClient.post<LoyaltyCard>('/loyalty/cards', card);
    return data;
  },

  async updateCard(id: string, card: UpdateLoyaltyCardDto): Promise<LoyaltyCard> {
    const { data } = await apiClient.patch<LoyaltyCard>(`/loyalty/cards/${id}`, card);
    return data;
  },

  async changeCardStatus(id: string, status: LoyaltyCardStatus): Promise<LoyaltyCard> {
    const { data } = await apiClient.post<LoyaltyCard>(`/loyalty/cards/${id}/status`, { status });
    return data;
  },

  async getCardTransactions(cardId: string): Promise<LoyaltyTransaction[]> {
    const { data } = await apiClient.get<LoyaltyTransaction[]>(`/loyalty/cards/${cardId}/transactions`);
    return data;
  },

  async getCustomerTransactions(customerId: string): Promise<LoyaltyTransaction[]> {
    const { data } = await apiClient.get<LoyaltyTransaction[]>(`/loyalty/customers/${customerId}/transactions`);
    return data;
  },

  async sellCard(sellCardDto: {
    programId: string;
    customerId: string;
    vehicleId?: string;
    purchasePrice: number;
    notes?: string;
  }): Promise<{
    card: LoyaltyCard;
    invoice?: any;
    transaction: LoyaltyTransaction;
  }> {
    const { data } = await apiClient.post<{
      card: LoyaltyCard;
      invoice?: any;
      transaction: LoyaltyTransaction;
    }>('/loyalty/cards/sell', sellCardDto);
    return data;
  },

  // Work Orders
  async applyLoyaltyToWorkOrder(workOrderId: string): Promise<{
    workOrder: WorkOrder;
    appliedCards: string[];
    appliedTransactions: string[];
  }> {
    const { data } = await apiClient.post<{
      workOrder: WorkOrder;
      appliedCards: string[];
      appliedTransactions: string[];
    }>(`/loyalty/work-orders/${workOrderId}/apply`);
    return data;
  },
};

