import { useQuery } from "@tanstack/react-query";
import { dashboardApi, TechnicianStat } from "@/api/dashboardApi";
import { startOfDay, endOfDay } from "date-fns";

export const useTechnicianStats = (dateRange: { from: Date; to: Date }) => {
  const fromDate = startOfDay(dateRange.from);
  const toDate = endOfDay(dateRange.to);

  const { data: technicians, isLoading } = useQuery({
    queryKey: ['dashboard', 'technician-stats', fromDate.toISOString(), toDate.toISOString()],
    queryFn: () => dashboardApi.getTechnicianStats(fromDate, toDate),
    staleTime: 30000, // Cache for 30 seconds
  });

  return {
    technicians: technicians || [],
    loading: isLoading,
  };
};

export type { TechnicianStat };
