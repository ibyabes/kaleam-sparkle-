import apiClient from './apiClient';

export interface DashboardStats {
  customerCount: number;
  vehicleCount: number;
  workOrderCount: number;
  invoiceCount: number;
  todayRevenue: number;
  activeJobs: number;
  pendingInvoices: number;
}

export interface FinancialStats {
  totalReceived: number;
  cash: number;
  card: number;
  bank: number;
}

export interface ProfitStats {
  sales: number;
  expenses: number;
  profit: number;
}

export interface WorkOrderStats {
  waiting: number;
  inProgress: number;
  completed: number;
  pending: number;
}

export interface TechnicianStat {
  id: string;
  name: string;
  avatar_url: string | null;
  completedOrders: number;
  inProgressOrders: number;
  pendingOrders: number;
  waitingOrders: number;
  totalOrders: number;
}

export const dashboardApi = {
  async getStats(): Promise<DashboardStats> {
    const { data } = await apiClient.get<DashboardStats>('/dashboard/stats');
    return data;
  },

  async getFinancialStats(from?: Date, to?: Date): Promise<FinancialStats> {
    const params: Record<string, string> = {};
    if (from) {
      params.from = from.toISOString();
    }
    if (to) {
      params.to = to.toISOString();
    }
    const { data } = await apiClient.get<FinancialStats>('/dashboard/financial-stats', { params });
    return data;
  },

  async getProfitStats(from?: Date, to?: Date): Promise<ProfitStats> {
    const params: Record<string, string> = {};
    if (from) {
      params.from = from.toISOString();
    }
    if (to) {
      params.to = to.toISOString();
    }
    const { data } = await apiClient.get<ProfitStats>('/dashboard/profit-stats', { params });
    return data;
  },

  async getWorkOrderStats(from?: Date, to?: Date): Promise<WorkOrderStats> {
    const params: Record<string, string> = {};
    if (from) {
      params.from = from.toISOString();
    }
    if (to) {
      params.to = to.toISOString();
    }
    const { data } = await apiClient.get<WorkOrderStats>('/dashboard/work-order-stats', { params });
    return data;
  },

  async getTechnicianStats(from?: Date, to?: Date): Promise<TechnicianStat[]> {
    const params: Record<string, string> = {};
    if (from) {
      params.from = from.toISOString();
    }
    if (to) {
      params.to = to.toISOString();
    }
    const { data } = await apiClient.get<TechnicianStat[]>('/dashboard/technician-stats', { params });
    return data;
  },
};

