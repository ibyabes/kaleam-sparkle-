import { useQuery } from "@tanstack/react-query";
import { dashboardApi, FinancialStats } from "@/api/dashboardApi";
import { startOfDay, endOfDay } from "date-fns";

export const useFinancialStats = (dateRange: { from: Date; to: Date }): FinancialStats & { loading: boolean } => {
  const fromDate = startOfDay(dateRange.from);
  const toDate = endOfDay(dateRange.to);

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', 'financial-stats', fromDate.toISOString(), toDate.toISOString()],
    queryFn: () => dashboardApi.getFinancialStats(fromDate, toDate),
    staleTime: 30000, // Cache for 30 seconds
  });

  return {
    ...(data || {
      totalReceived: 0,
      cash: 0,
      card: 0,
      bank: 0,
    }),
    loading: isLoading,
  };
};

export type { FinancialStats };
