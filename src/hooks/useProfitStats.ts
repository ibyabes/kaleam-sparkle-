import { useQuery } from "@tanstack/react-query";
import { dashboardApi, ProfitStats } from "@/api/dashboardApi";
import { startOfDay, endOfDay } from "date-fns";

export const useProfitStats = (dateRange: { from: Date; to: Date }): ProfitStats & { loading: boolean } => {
  const fromDate = startOfDay(dateRange.from);
  const toDate = endOfDay(dateRange.to);

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', 'profit-stats', fromDate.toISOString(), toDate.toISOString()],
    queryFn: () => dashboardApi.getProfitStats(fromDate, toDate),
    staleTime: 30000, // Cache for 30 seconds
  });

  return {
    ...(data || {
      sales: 0,
      expenses: 0,
      profit: 0,
    }),
    loading: isLoading,
  };
};

export type { ProfitStats };
