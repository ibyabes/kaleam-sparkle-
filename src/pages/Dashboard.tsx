import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Plus, Users } from "lucide-react";
import HeroCard from "@/components/HeroCard";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/DateRangePicker";
import { WorkOrderStatsCards } from "@/components/dashboard/WorkOrderStatsCards";
import { FinancialFlowCard } from "@/components/dashboard/FinancialFlowCard";
import { ProfitCard } from "@/components/dashboard/ProfitCard";
import { DraggableAccountsGrid } from "@/components/dashboard/DraggableAccountsGrid";
import { TechnicianPerformance } from "@/components/dashboard/TechnicianPerformance";
import { useWorkOrderStats } from "@/hooks/useWorkOrderStats";
import { useFinancialStats } from "@/hooks/useFinancialStats";
import { useProfitStats } from "@/hooks/useProfitStats";
import { useAccountBalances } from "@/hooks/useAccountBalances";
import { useTechnicianStats } from "@/hooks/useTechnicianStats";
import { useDashboardStats } from "@/hooks/useDashboardStats";
import { DateRange } from "react-day-picker";
import { subDays } from "date-fns";

const Dashboard = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  const stableRange = useMemo(() => {
    const from = dateRange?.from ?? subDays(new Date(), 30);
    const to = dateRange?.to ?? new Date();
    return { from, to };
  }, [dateRange?.from?.getTime(), dateRange?.to?.getTime()]);

  const { data: dashboardStats, isLoading: dashboardLoading } = useDashboardStats();
  const workOrderStats = useWorkOrderStats(stableRange);
  const financialStats = useFinancialStats(stableRange);
  const profitStats = useProfitStats(stableRange);
  const { technicians, loading: techLoading } = useTechnicianStats(stableRange);
  const { accounts, setAccounts, loading: accountsLoading } = useAccountBalances();

  const quickActions = [
    {
      icon: Plus,
      label: t("dashboard.createWorkOrder"),
      onClick: () => navigate("/work-orders/create"),
    },
    {
      icon: Users,
      label: t("dashboard.customers.title"),
      onClick: () => navigate("/customers"),
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Hero Card with Date Range Picker */}
        <HeroCard
          emoji="📊"
          title={t("dashboard.heroTitle")}
          subtitle={t("dashboard.heroSubtitle")}
          buttonText={t("dashboard.createWorkOrder")}
          onButtonClick={() => navigate("/work-orders/create")}
        >
          <div className="mt-4">
            <DateRangePicker dateRange={dateRange} onDateRangeChange={setDateRange} />
          </div>
        </HeroCard>

        {/* Work Order Stats */}
        <WorkOrderStatsCards stats={workOrderStats} />

        {/* Financial Flow & Profit */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <FinancialFlowCard stats={financialStats} />
          <ProfitCard stats={profitStats} />
        </div>

        {/* Draggable Accounts Grid */}
        <DraggableAccountsGrid
          accounts={accounts}
          loading={accountsLoading}
          onReorder={setAccounts}
        />

        {/* Technician Performance & Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TechnicianPerformance technicians={technicians} loading={techLoading} />

          <Card className="p-6 bg-card/50 backdrop-blur-sm border-border/50">
            <h3 className="text-lg font-semibold mb-4">{t("common.quickActions")}</h3>
            <div className="grid grid-cols-1 gap-3">
              {quickActions.map((action, index) => (
                <Button
                  key={index}
                  variant="outline"
                  className="h-auto py-4 justify-start gap-3 hover:bg-primary/5"
                  onClick={action.onClick}
                >
                  <div className="p-2 rounded-lg bg-primary/10">
                    <action.icon className="h-5 w-5 text-primary" />
                  </div>
                  <span className="font-medium">{action.label}</span>
                </Button>
              ))}
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
