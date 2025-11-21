import { useQuery } from "@tanstack/react-query";
import { dashboardApi, WorkOrderStats } from "@/api/dashboardApi";
import { startOfDay, endOfDay } from "date-fns";

export const useWorkOrderStats = (dateRange: { from: Date; to: Date }): WorkOrderStats & { loading: boolean } => {
  const fromDate = startOfDay(dateRange.from);
  const toDate = endOfDay(dateRange.to);

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', 'work-order-stats', fromDate.toISOString(), toDate.toISOString()],
    queryFn: () => dashboardApi.getWorkOrderStats(fromDate, toDate),
    staleTime: 30000, // Cache for 30 seconds
  });

  return {
    ...(data || {
      waiting: 0,
      inProgress: 0,
      completed: 0,
      pending: 0,
    }),
    loading: isLoading,
  };
};

export type { WorkOrderStats };
