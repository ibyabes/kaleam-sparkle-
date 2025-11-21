import apiClient from './apiClient';
import {
  Expense,
  ExpenseCategory,
  CreateExpenseDto,
  UpdateExpenseDto,
  CreateExpenseCategoryDto,
  UpdateExpenseCategoryDto,
} from '@/types';
import { ApprovalStatus } from '@/types';

export interface ExpenseFilters {
  categoryId?: string;
  approvalStatus?: ApprovalStatus;
  dateFrom?: string;
  dateTo?: string;
}

export const expensesApi = {
  // Categories
  async getAllCategories(): Promise<ExpenseCategory[]> {
    const { data } = await apiClient.get<ExpenseCategory[]>('/expense-categories');
    return data;
  },

  async getCategoryById(id: string): Promise<ExpenseCategory> {
    const { data } = await apiClient.get<ExpenseCategory>(`/expense-categories/${id}`);
    return data;
  },

  async createCategory(category: CreateExpenseCategoryDto): Promise<ExpenseCategory> {
    const { data } = await apiClient.post<ExpenseCategory>('/expense-categories', category);
    return data;
  },

  async updateCategory(id: string, category: UpdateExpenseCategoryDto): Promise<ExpenseCategory> {
    const { data } = await apiClient.patch<ExpenseCategory>(`/expense-categories/${id}`, category);
    return data;
  },

  async deleteCategory(id: string): Promise<void> {
    await apiClient.delete(`/expense-categories/${id}`);
  },

  // Expenses
  async getAllExpenses(filters?: ExpenseFilters): Promise<Expense[]> {
    const { data } = await apiClient.get<Expense[]>('/expenses', { params: filters });
    return data;
  },

  async getExpenseById(id: string): Promise<Expense> {
    const { data } = await apiClient.get<Expense>(`/expenses/${id}`);
    return data;
  },

  async createExpense(expense: CreateExpenseDto): Promise<Expense> {
    const { data } = await apiClient.post<Expense>('/expenses', expense);
    return data;
  },

  async updateExpense(id: string, expense: UpdateExpenseDto): Promise<Expense> {
    const { data } = await apiClient.patch<Expense>(`/expenses/${id}`, expense);
    return data;
  },

  async approveExpense(id: string): Promise<Expense> {
    const { data } = await apiClient.post<Expense>(`/expenses/${id}/approve`);
    return data;
  },

  async rejectExpense(id: string): Promise<Expense> {
    const { data } = await apiClient.post<Expense>(`/expenses/${id}/reject`);
    return data;
  },

  async deleteExpense(id: string): Promise<void> {
    await apiClient.delete(`/expenses/${id}`);
  },
};

