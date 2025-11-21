import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { startOfMonth, endOfMonth, subMonths, format } from "date-fns";

export interface TechnicianDetails {
  id: string;
  name: string;
  avatar_url: string | null;
  phone: string | null;
  address: string | null;
}

export interface WorkOrderWithDetails {
  id: string;
  work_order_number: string;
  status: string;
  created_at: string;
  customer_name: string;
  vehicle_plate: string;
  service_name: string;
}

export interface MonthlyStats {
  month: string;
  completed: number;
  inProgress: number;
  pending: number;
  waiting: number;
  total: number;
}

export const useTechnicianDetail = (technicianId: string) => {
  const { user } = useAuth();
  const [technician, setTechnician] = useState<TechnicianDetails | null>(null);
  const [workOrders, setWorkOrders] = useState<WorkOrderWithDetails[]>([]);
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !technicianId) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      setLoading(true);

      try {
        // Fetch technician profile
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, phone, address")
          .eq("id", technicianId)
          .single();

        if (profileError) throw profileError;

        setTechnician({
          id: profile.id,
          name: profile.full_name || "غير معروف",
          avatar_url: profile.avatar_url,
          phone: profile.phone,
          address: profile.address,
        });

        // Fetch work orders
        const { data: orders, error: ordersError } = await supabase
          .from("work_orders")
          .select(`
            id,
            work_order_number,
            status,
            created_at,
            customers(name),
            vehicles(plate_number),
            services(name)
          `)
          .eq("technician_id", technicianId)
          .order("created_at", { ascending: false });

        if (ordersError) throw ordersError;

        const formattedOrders: WorkOrderWithDetails[] = orders.map((order: any) => ({
          id: order.id,
          work_order_number: order.work_order_number,
          status: order.status,
          created_at: order.created_at,
          customer_name: order.customers?.name || "غير معروف",
          vehicle_plate: order.vehicles?.plate_number || "غير معروف",
          service_name: order.services?.name || "غير معروف",
        }));

        setWorkOrders(formattedOrders);

        // Calculate monthly stats for last 6 months
        const stats: MonthlyStats[] = [];
        for (let i = 0; i < 6; i++) {
          const monthDate = subMonths(new Date(), i);
          const monthStart = startOfMonth(monthDate);
          const monthEnd = endOfMonth(monthDate);

          const monthOrders = orders.filter((order: any) => {
            const orderDate = new Date(order.created_at);
            return orderDate >= monthStart && orderDate <= monthEnd;
          });

          stats.push({
            month: format(monthDate, "MMM yyyy"),
            completed: monthOrders.filter((o: any) => o.status === "completed").length,
            inProgress: monthOrders.filter((o: any) => o.status === "in_progress").length,
            pending: monthOrders.filter((o: any) => o.status === "pending").length,
            waiting: monthOrders.filter((o: any) => o.status === "waiting").length,
            total: monthOrders.length,
          });
        }

        setMonthlyStats(stats.reverse());
      } catch (error) {
        console.error("Error fetching technician details:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, technicianId]);

  return { technician, workOrders, monthlyStats, loading };
};
