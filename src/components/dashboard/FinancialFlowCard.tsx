import { motion } from "framer-motion";
import { Wallet, CreditCard, Building2, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useTranslation } from "react-i18next";
import { useCurrency } from "@/hooks/useCurrency";
import { formatCurrency } from "@/lib/currency";
import { Skeleton } from "@/components/ui/skeleton";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { cn } from "@/lib/utils";

interface FinancialFlowCardProps {
  stats: {
    totalReceived: number;
    cash: number;
    card: number;
    bank: number;
    loading: boolean;
  };
}

export const FinancialFlowCard = ({ stats }: FinancialFlowCardProps) => {
  const { t } = useTranslation();
  const { currency } = useCurrency();

  const paymentMethods = [
    {
      label: t("dashboard.financial.cash"),
      value: stats.cash,
      icon: Wallet,
      color: "hsl(var(--chart-1))",
    },
    {
      label: t("dashboard.financial.card"),
      value: stats.card,
      icon: CreditCard,
      color: "hsl(var(--chart-2))",
    },
    {
      label: t("dashboard.financial.bank"),
      value: stats.bank,
      icon: Building2,
      color: "hsl(var(--chart-3))",
    },
  ];

  const chartData = paymentMethods
    .filter((method) => method.value > 0)
    .map((method) => ({
      name: method.label,
      value: method.value,
      color: method.color,
    }));

  if (stats.loading) {
    return (
      <Card className="p-6 bg-gradient-to-br from-primary/5 to-primary/10 backdrop-blur-sm border-border/50">
        <Skeleton className="h-6 w-48 mb-6" />
        <Skeleton className="h-16 w-full mb-6" />
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="p-6 bg-gradient-to-br from-primary/5 to-primary/10 backdrop-blur-sm border-border/50">
        <div className="flex items-center gap-2 mb-6">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">{t("dashboard.financial.title")}</h3>
        </div>

        <motion.div
          className="mb-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <p className="text-sm text-muted-foreground mb-1">
            {t("dashboard.financial.totalReceived")}
          </p>
          <motion.p
            className="text-4xl font-bold"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring" }}
          >
            {formatCurrency(stats.totalReceived, currency)}
          </motion.p>
        </motion.div>

        {chartData.length > 0 && (
          <div className="mb-6 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-card border border-border p-2 rounded-lg shadow-lg">
                          <p className="text-sm font-medium">{payload[0].name}</p>
                          <p className="text-sm text-primary">
                            {formatCurrency(payload[0].value as number, currency)}
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="space-y-3">
          {paymentMethods.map((method, index) => (
            <motion.div
              key={method.label}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + index * 0.1 }}
              className="flex items-center justify-between p-3 rounded-lg bg-card/50 backdrop-blur-sm"
            >
              <div className="flex items-center gap-3">
                <div
                  className={cn("p-2 rounded-lg")}
                  style={{ backgroundColor: `${method.color}20` }}
                >
                  <method.icon
                    className="h-4 w-4"
                    style={{ color: method.color }}
                  />
                </div>
                <span className="text-sm font-medium">{method.label}</span>
              </div>
              <span className="font-semibold">
                {formatCurrency(method.value, currency)}
              </span>
            </motion.div>
          ))}
        </div>
      </Card>
    </motion.div>
  );
};
