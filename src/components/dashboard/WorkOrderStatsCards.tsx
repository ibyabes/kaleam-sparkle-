import { motion } from "framer-motion";
import { ClipboardList, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface WorkOrderStatsCardsProps {
  stats: {
    waiting: number;
    inProgress: number;
    completed: number;
    pending: number;
    loading: boolean;
  };
}

export const WorkOrderStatsCards = ({ stats }: WorkOrderStatsCardsProps) => {
  const { t } = useTranslation();

  const statCards = [
    {
      key: "waiting",
      label: t("dashboard.workOrderStats.waiting"),
      value: stats.waiting,
      icon: ClipboardList,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
    },
    {
      key: "inProgress",
      label: t("dashboard.workOrderStats.inProgress"),
      value: stats.inProgress,
      icon: Clock,
      color: "text-yellow-500",
      bgColor: "bg-yellow-500/10",
    },
    {
      key: "completed",
      label: t("dashboard.workOrderStats.completed"),
      value: stats.completed,
      icon: CheckCircle2,
      color: "text-green-500",
      bgColor: "bg-green-500/10",
    },
    {
      key: "pending",
      label: t("dashboard.workOrderStats.pending"),
      value: stats.pending,
      icon: AlertCircle,
      color: "text-orange-500",
      bgColor: "bg-orange-500/10",
    },
  ];

  if (stats.loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="p-6">
            <Skeleton className="h-8 w-8 mb-4 rounded-xl" />
            <Skeleton className="h-10 w-20 mb-2" />
            <Skeleton className="h-4 w-32" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {statCards.map((stat, index) => (
        <motion.div
          key={stat.key}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <Card className="p-6 hover:shadow-lg transition-all cursor-pointer bg-card/50 backdrop-blur-sm border-border/50">
            <div className={cn("p-3 rounded-xl w-fit mb-4", stat.bgColor)}>
              <stat.icon className={cn("h-6 w-6", stat.color)} />
            </div>
            <motion.div
              className="text-3xl font-bold mb-2"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: index * 0.1 + 0.2, type: "spring" }}
            >
              {stat.value}
            </motion.div>
            <div className="text-sm text-muted-foreground">{stat.label}</div>
          </Card>
        </motion.div>
      ))}
    </div>
  );
};
