import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { loyaltyApi, LoyaltyCardFilters } from '@/api/loyaltyApi';
import {
  LoyaltyProgram,
  LoyaltyCard,
  LoyaltyTransaction,
  CreateLoyaltyProgramDto,
  UpdateLoyaltyProgramDto,
  CreateLoyaltyCardDto,
  UpdateLoyaltyCardDto,
  LoyaltyCardStatus,
} from '@/types';

// Programs
export const useLoyaltyPrograms = () => {
  return useQuery({
    queryKey: ['loyalty-programs'],
    queryFn: () => loyaltyApi.getAllPrograms(),
  });
};

export const useLoyaltyProgram = (id: string | null) => {
  return useQuery({
    queryKey: ['loyalty-programs', id],
    queryFn: () => {
      if (!id) throw new Error('Program ID is required');
      return loyaltyApi.getProgramById(id);
    },
    enabled: !!id,
  });
};

export const useCreateLoyaltyProgram = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateLoyaltyProgramDto) => loyaltyApi.createProgram(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-programs'] });
    },
  });
};

export const useUpdateLoyaltyProgram = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateLoyaltyProgramDto }) =>
      loyaltyApi.updateProgram(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-programs'] });
    },
  });
};

export const useDeleteLoyaltyProgram = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => loyaltyApi.deleteProgram(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-programs'] });
      queryClient.invalidateQueries({ queryKey: ['loyalty-cards'] });
    },
  });
};

// Cards
export const useLoyaltyCards = (filters?: LoyaltyCardFilters) => {
  return useQuery({
    queryKey: ['loyalty-cards', filters],
    queryFn: () => loyaltyApi.getAllCards(filters),
  });
};

export const useLoyaltyCard = (id: string | null) => {
  return useQuery({
    queryKey: ['loyalty-cards', id],
    queryFn: () => {
      if (!id) throw new Error('Card ID is required');
      return loyaltyApi.getCardById(id);
    },
    enabled: !!id,
  });
};

export const useCustomerLoyaltyCards = (customerId: string | null) => {
  return useQuery({
    queryKey: ['loyalty-cards', 'customer', customerId],
    queryFn: () => {
      if (!customerId) throw new Error('Customer ID is required');
      return loyaltyApi.getCustomerCards(customerId);
    },
    enabled: !!customerId,
  });
};

export const useCreateLoyaltyCard = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateLoyaltyCardDto) => loyaltyApi.createCard(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-cards'] });
      queryClient.invalidateQueries({
        queryKey: ['loyalty-cards', 'customer', variables.customerId],
      });
    },
  });
};

export const useUpdateLoyaltyCard = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateLoyaltyCardDto }) =>
      loyaltyApi.updateCard(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-cards'] });
      queryClient.invalidateQueries({ queryKey: ['loyalty-cards', variables.id] });
    },
  });
};

export const useChangeLoyaltyCardStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: LoyaltyCardStatus }) =>
      loyaltyApi.changeCardStatus(id, status),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-cards'] });
      queryClient.invalidateQueries({ queryKey: ['loyalty-cards', variables.id] });
    },
  });
};

export const useLoyaltyCardTransactions = (cardId: string | null) => {
  return useQuery({
    queryKey: ['loyalty-cards', cardId, 'transactions'],
    queryFn: () => {
      if (!cardId) throw new Error('Card ID is required');
      return loyaltyApi.getCardTransactions(cardId);
    },
    enabled: !!cardId,
  });
};

// Work Orders
export const useApplyLoyaltyToWorkOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (workOrderId: string) => loyaltyApi.applyLoyaltyToWorkOrder(workOrderId),
    onSuccess: (_, workOrderId) => {
      queryClient.invalidateQueries({ queryKey: ['work-orders', workOrderId] });
      queryClient.invalidateQueries({ queryKey: ['work-orders'] });
      queryClient.invalidateQueries({ queryKey: ['loyalty-cards'] });
    },
  });
};

