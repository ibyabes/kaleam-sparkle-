import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { workOrdersApi } from '@/api/workOrdersApi';
import {
  WorkOrder,
  CreateWorkOrderDto,
  UpdateWorkOrderDto,
  AddServiceDto,
  WorkOrderStatus,
} from '@/types';
import { useAuthStore } from '@/stores/useAuthStore';

export const useWorkOrders = () => {
  const { organizationId } = useAuthStore();
  return useQuery({
    queryKey: ['work-orders'],
    queryFn: () => workOrdersApi.getAll(),
    enabled: Boolean(organizationId),
    refetchOnWindowFocus: true,
    staleTime: 0,
    gcTime: 0,
    retry: 1,
  });
};

export const useWorkOrder = (id: string | null) => {
  return useQuery({
    queryKey: ['work-orders', id],
    queryFn: () => {
      if (!id) throw new Error('Work order ID is required');
      return workOrdersApi.getById(id);
    },
    enabled: !!id,
  });
};

export const useCreateWorkOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateWorkOrderDto) => workOrdersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['work-orders'] });
    },
  });
};

export const useUpdateWorkOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateWorkOrderDto }) =>
      workOrdersApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['work-orders'] });
      queryClient.invalidateQueries({ queryKey: ['work-orders', variables.id] });
    },
  });
};

export const useAddServiceToWorkOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: AddServiceDto }) =>
      workOrdersApi.addService(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['work-orders', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['work-orders'] });
    },
  });
};

export const useChangeWorkOrderStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: WorkOrderStatus }) =>
      workOrdersApi.changeStatus(id, status),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['work-orders'] });
      queryClient.invalidateQueries({ queryKey: ['work-orders', variables.id] });
    },
  });
};

export const useDeleteWorkOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => workOrdersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['work-orders'] });
    },
  });
};

export const useWorkOrderHistory = (id: string | null) => {
  return useQuery({
    queryKey: ['work-orders', id, 'history'],
    queryFn: () => {
      if (!id) throw new Error('Work order ID is required');
      return workOrdersApi.getHistory(id);
    },
    enabled: !!id,
  });
};

