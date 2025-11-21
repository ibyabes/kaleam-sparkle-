import { useQuery } from "@tanstack/react-query";
import { dashboardApi, DashboardStats } from "@/api/dashboardApi";

export function useDashboardStats() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => dashboardApi.getStats(),
    staleTime: 30000, // Cache for 30 seconds
  });

  return {
    data: data || {
      customerCount: 0,
      vehicleCount: 0,
      workOrderCount: 0,
      invoiceCount: 0,
      todayRevenue: 0,
      activeJobs: 0,
      pendingInvoices: 0,
      loading: isLoading,
    },
    isLoading,
  };
}

export type { DashboardStats };
