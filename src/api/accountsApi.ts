import apiClient from './apiClient';
import {
  Account,
  CreateAccountDto,
  UpdateAccountDto,
  JournalEntry,
  CreateJournalEntryDto,
  LedgerEntry,
} from '@/types';

export const accountsApi = {
  // Accounts
  async getAllAccounts(): Promise<Account[]> {
    const { data } = await apiClient.get<Account[]>('/accounts');
    return data;
  },

  async getAccountById(id: string): Promise<Account> {
    const { data } = await apiClient.get<Account>(`/accounts/${id}`);
    return data;
  },

  async createAccount(account: CreateAccountDto): Promise<Account> {
    const { data } = await apiClient.post<Account>('/accounts', account);
    return data;
  },

  async updateAccount(id: string, account: UpdateAccountDto): Promise<Account> {
    const { data } = await apiClient.patch<Account>(`/accounts/${id}`, account);
    return data;
  },

  async deleteAccount(id: string): Promise<void> {
    await apiClient.delete(`/accounts/${id}`);
  },

  async getAccountBalance(id: string, asOfDate?: string): Promise<{ account: Account; balance: number; debitTotal: number; creditTotal: number }> {
    const params = asOfDate ? { asOfDate } : {};
    const { data } = await apiClient.get<{ account: Account; balance: number; debitTotal: number; creditTotal: number }>(`/accounts/${id}/balance`, { params });
    return data;
  },

  // Journal Entries
  async getAllJournalEntries(filters?: {
    referenceType?: string;
    referenceId?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<JournalEntry[]> {
    const { data } = await apiClient.get<JournalEntry[]>('/journal', { params: filters });
    return data;
  },

  async createJournalEntry(entry: CreateJournalEntryDto): Promise<JournalEntry> {
    const { data } = await apiClient.post<JournalEntry>('/journal', entry);
    return data;
  },

  // Ledger Entries
  async getLedgerForAccount(accountId: string, filters?: {
    dateFrom?: string;
    dateTo?: string;
  }): Promise<LedgerEntry[]> {
    const { data } = await apiClient.get<LedgerEntry[]>(`/ledger/${accountId}`, { params: filters });
    return data;
  },

  async initializeDefaultAccounts(): Promise<Account[]> {
    const { data } = await apiClient.post<Account[]>('/accounts/initialize');
    return data;
  },
};

