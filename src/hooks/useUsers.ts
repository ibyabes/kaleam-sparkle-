import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi, UpdateUserDto, ChangePasswordDto } from '@/api/usersApi';
import { User } from '@/types';

export const useUsers = (organizationId?: string) => {
  return useQuery({
    queryKey: ['users', organizationId],
    queryFn: () => usersApi.getAll(organizationId),
    enabled: Boolean(organizationId),
    refetchOnWindowFocus: true,
    staleTime: 0,
    gcTime: 0,
    retry: 1,
  });
};

export const useUser = (id: string | null) => {
  return useQuery({
    queryKey: ['users', id],
    queryFn: () => {
      if (!id) throw new Error('User ID is required');
      return usersApi.getById(id);
    },
    enabled: !!id,
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserDto }) =>
      usersApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['users', variables.id] });
    },
  });
};

export const useChangePassword = () => {
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ChangePasswordDto }) =>
      usersApi.changePassword(id, data),
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => usersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

