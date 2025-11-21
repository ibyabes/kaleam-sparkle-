import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { invoicesApi } from '@/api/invoicesApi';
import { Invoice, CreateInvoiceDto, UpdateInvoiceDto, InvoiceStatus } from '@/types';
import { useAuthStore } from '@/stores/useAuthStore';

export const useInvoices = () => {
  const { organizationId } = useAuthStore();
  return useQuery({
    queryKey: ['invoices'],
    queryFn: () => invoicesApi.getAll(),
    enabled: Boolean(organizationId),
    refetchOnWindowFocus: true,
    staleTime: 0,
    gcTime: 0,
    retry: 1,
  });
};

export const useInvoice = (id: string | null) => {
  return useQuery({
    queryKey: ['invoices', id],
    queryFn: () => {
      if (!id) throw new Error('Invoice ID is required');
      return invoicesApi.getById(id);
    },
    enabled: !!id,
  });
};

export const useCreateInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateInvoiceDto) => invoicesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['work-orders'] });
    },
  });
};

export const useUpdateInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateInvoiceDto }) =>
      invoicesApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoices', variables.id] });
    },
  });
};

export const useChangeInvoiceStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: InvoiceStatus }) =>
      invoicesApi.changeStatus(id, status),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoices', variables.id] });
    },
  });
};

export const useDeleteInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => invoicesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
  });
};

export const useInvoicePayments = (invoiceId: string | null) => {
  return useQuery({
    queryKey: ['invoices', invoiceId, 'payments'],
    queryFn: () => {
      if (!invoiceId) throw new Error('Invoice ID is required');
      return invoicesApi.getPayments(invoiceId);
    },
    enabled: !!invoiceId,
  });
};

