import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { servicesApi } from '@/api/servicesApi';
import { serviceGroupsApi } from '@/api/serviceGroupsApi';
import { Service, CreateServiceDto, UpdateServiceDto, ServiceGroup, CreateServiceGroupDto, UpdateServiceGroupDto } from '@/types';

// Service Groups
export const useServiceGroups = (organizationId?: string | null) => {
  return useQuery({
    queryKey: ['service-groups'],
    queryFn: () => serviceGroupsApi.getAll(),
    enabled: Boolean(organizationId),
    refetchOnWindowFocus: true,
    staleTime: 0,
    gcTime: 0, // renamed from cacheTime in v5
    retry: 1,
  });
};

export const useServiceGroup = (id: string | null) => {
  return useQuery({
    queryKey: ['service-groups', id],
    queryFn: () => {
      if (!id) throw new Error('Service group ID is required');
      return serviceGroupsApi.getById(id);
    },
    enabled: !!id,
  });
};

export const useCreateServiceGroup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateServiceGroupDto) => serviceGroupsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-groups'] });
    },
  });
};

export const useUpdateServiceGroup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateServiceGroupDto }) =>
      serviceGroupsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-groups'] });
    },
  });
};

export const useDeleteServiceGroup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => serviceGroupsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-groups'] });
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
};

// Services
export const useServices = (organizationId?: string | null) => {
  return useQuery({
    queryKey: ['services'],
    queryFn: () => servicesApi.getAll(),
    enabled: Boolean(organizationId),
    refetchOnWindowFocus: true,
    staleTime: 0,
    gcTime: 0, // renamed from cacheTime in v5
    retry: 1,
  });
};

export const useService = (id: string | null) => {
  return useQuery({
    queryKey: ['services', id],
    queryFn: () => {
      if (!id) throw new Error('Service ID is required');
      return servicesApi.getById(id);
    },
    enabled: !!id,
  });
};

export const useCreateService = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateServiceDto) => servicesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      queryClient.invalidateQueries({ queryKey: ['service-groups'] });
    },
  });
};

export const useUpdateService = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateServiceDto }) =>
      servicesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
};

export const useDeleteService = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => servicesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
};

