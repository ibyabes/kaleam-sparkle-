import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customersApi } from '@/api/customersApi';
import { Customer, CreateCustomerDto, UpdateCustomerDto } from '@/types';
import { useAuthStore } from '@/stores/useAuthStore';

export const useCustomers = () => {
  const { organizationId } = useAuthStore();
  return useQuery({
    queryKey: ['customers'],
    queryFn: () => customersApi.getAll(),
    enabled: Boolean(organizationId),
    refetchOnWindowFocus: true,
    staleTime: 0,
    gcTime: 0,
    retry: 1,
  });
};

export const useCustomer = (id: string | null) => {
  return useQuery({
    queryKey: ['customers', id],
    queryFn: () => {
      if (!id) throw new Error('Customer ID is required');
      return customersApi.getById(id);
    },
    enabled: !!id,
  });
};

export const useCreateCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateCustomerDto) => customersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
};

export const useUpdateCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCustomerDto }) =>
      customersApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customers', variables.id] });
    },
  });
};

export const useDeleteCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => customersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
};

