import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { vehiclesApi } from '@/api/vehiclesApi';
import { Vehicle, CreateVehicleDto, UpdateVehicleDto } from '@/types';

export const useVehicles = (customerId: string | null) => {
  return useQuery({
    queryKey: ['vehicles', customerId],
    queryFn: () => {
      if (!customerId) throw new Error('Customer ID is required');
      return vehiclesApi.getByCustomer(customerId);
    },
    enabled: !!customerId,
  });
};

export const useVehicle = (customerId: string | null, vehicleId: string | null) => {
  return useQuery({
    queryKey: ['vehicles', customerId, vehicleId],
    queryFn: () => {
      if (!customerId || !vehicleId) throw new Error('Customer ID and Vehicle ID are required');
      return vehiclesApi.getById(customerId, vehicleId);
    },
    enabled: !!customerId && !!vehicleId,
  });
};

export const useCreateVehicle = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ customerId, data }: { customerId: string; data: CreateVehicleDto }) =>
      vehiclesApi.create(customerId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['vehicles', variables.customerId] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
};

export const useUpdateVehicle = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      customerId,
      vehicleId,
      data,
    }: {
      customerId: string;
      vehicleId: string;
      data: UpdateVehicleDto;
    }) => vehiclesApi.update(customerId, vehicleId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['vehicles', variables.customerId] });
      queryClient.invalidateQueries({
        queryKey: ['vehicles', variables.customerId, variables.vehicleId],
      });
    },
  });
};

export const useDeleteVehicle = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ customerId, vehicleId }: { customerId: string; vehicleId: string }) =>
      vehiclesApi.delete(customerId, vehicleId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['vehicles', variables.customerId] });
    },
  });
};

