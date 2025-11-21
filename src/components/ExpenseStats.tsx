import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrency } from "@/hooks/useCurrency";
import { DollarSign, CheckCircle, Clock, Receipt } from "lucide-react";

interface ExpenseStatsProps {
  totalExpenses: number;
  approvedExpenses: number;
  pendingExpenses: number;
  expenseCount: number;
}

export function ExpenseStats({
  totalExpenses,
  approvedExpenses,
  pendingExpenses,
  expenseCount,
}: ExpenseStatsProps) {
  const { t } = useTranslation();
  const { formatCurrency } = useCurrency();

  const stats = [
    {
      title: t("accounting.expenses.stats.total"),
      value: formatCurrency(totalExpenses),
      icon: DollarSign,
      iconColor: "text-blue-600",
      bgColor: "bg-blue-100 dark:bg-blue-900/20",
    },
    {
      title: t("accounting.expenses.stats.approved"),
      value: formatCurrency(approvedExpenses),
      icon: CheckCircle,
      iconColor: "text-green-600",
      bgColor: "bg-green-100 dark:bg-green-900/20",
    },
    {
      title: t("accounting.expenses.stats.pending"),
      value: formatCurrency(pendingExpenses),
      icon: Clock,
      iconColor: "text-yellow-600",
      bgColor: "bg-yellow-100 dark:bg-yellow-900/20",
    },
    {
      title: t("accounting.expenses.stats.count"),
      value: expenseCount.toString(),
      icon: Receipt,
      iconColor: "text-purple-600",
      bgColor: "bg-purple-100 dark:bg-purple-900/20",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <Card key={stat.title}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
            <div className={`p-2 rounded-full ${stat.bgColor}`}>
              <stat.icon className={`w-4 h-4 ${stat.iconColor}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
