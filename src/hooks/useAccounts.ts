import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { accountsApi } from '@/api/accountsApi';
import { Account, CreateAccountDto, UpdateAccountDto, JournalEntry, CreateJournalEntryDto } from '@/types';

// Accounts
export const useAccounts = () => {
  return useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsApi.getAllAccounts(),
  });
};

export const useAccount = (id: string | null) => {
  return useQuery({
    queryKey: ['accounts', id],
    queryFn: () => {
      if (!id) throw new Error('Account ID is required');
      return accountsApi.getAccountById(id);
    },
    enabled: !!id,
  });
};

export const useAccountBalance = (id: string | null, asOfDate?: string) => {
  return useQuery({
    queryKey: ['accounts', id, 'balance', asOfDate],
    queryFn: () => {
      if (!id) throw new Error('Account ID is required');
      return accountsApi.getAccountBalance(id, asOfDate);
    },
    enabled: !!id,
  });
};

export const useCreateAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateAccountDto) => accountsApi.createAccount(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
};

export const useUpdateAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateAccountDto }) =>
      accountsApi.updateAccount(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['accounts', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['accounts', variables.id, 'balance'] });
    },
  });
};

export const useDeleteAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => accountsApi.deleteAccount(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
};

// Journal Entries
export const useJournalEntries = (filters?: {
  referenceType?: string;
  referenceId?: string;
  dateFrom?: string;
  dateTo?: string;
}) => {
  return useQuery({
    queryKey: ['journal-entries', filters],
    queryFn: () => accountsApi.getAllJournalEntries(filters),
  });
};

// Ledger Entries
export const useLedgerForAccount = (accountId: string | null, filters?: {
  dateFrom?: string;
  dateTo?: string;
}) => {
  return useQuery({
    queryKey: ['ledger', accountId, filters],
    queryFn: () => {
      if (!accountId) throw new Error('Account ID is required');
      return accountsApi.getLedgerForAccount(accountId, filters);
    },
    enabled: !!accountId,
  });
};

export const useJournalEntry = (id: string | null) => {
  return useQuery({
    queryKey: ['journal-entries', id],
    queryFn: () => {
      if (!id) throw new Error('Journal entry ID is required');
      return accountsApi.getJournalEntryById(id);
    },
    enabled: !!id,
  });
};

export const useCreateJournalEntry = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateJournalEntryDto) => accountsApi.createJournalEntry(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal-entries'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
};

