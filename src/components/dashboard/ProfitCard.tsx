import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, DollarSign, Receipt } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useTranslation } from "react-i18next";
import { useCurrency } from "@/hooks/useCurrency";
import { formatCurrency } from "@/lib/currency";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface ProfitCardProps {
  stats: {
    sales: number;
    expenses: number;
    profit: number;
    loading: boolean;
  };
}

export const ProfitCard = ({ stats }: ProfitCardProps) => {
  const { t } = useTranslation();
  const { currency } = useCurrency();

  const profitPercentage = stats.sales > 0 ? (stats.profit / stats.sales) * 100 : 0;
  const isProfit = stats.profit >= 0;

  if (stats.loading) {
    return (
      <Card className="p-6 bg-gradient-to-br from-green-500/5 to-emerald-500/10 backdrop-blur-sm border-border/50">
        <Skeleton className="h-6 w-48 mb-6" />
        <Skeleton className="h-16 w-full mb-6" />
        <div className="space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-4 w-full" />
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
      <Card
        className={cn(
          "p-6 backdrop-blur-sm border-border/50",
          isProfit
            ? "bg-gradient-to-br from-green-500/5 to-emerald-500/10"
            : "bg-gradient-to-br from-red-500/5 to-rose-500/10"
        )}
      >
        <div className="flex items-center gap-2 mb-6">
          {isProfit ? (
            <TrendingUp className="h-5 w-5 text-green-500" />
          ) : (
            <TrendingDown className="h-5 w-5 text-red-500" />
          )}
          <h3 className="text-lg font-semibold">{t("dashboard.profit.title")}</h3>
        </div>

        <motion.div
          className="mb-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <p className="text-sm text-muted-foreground mb-1">
            {isProfit ? t("dashboard.profit.profit") : t("dashboard.profit.loss")}
          </p>
          <motion.p
            className={cn(
              "text-4xl font-bold",
              isProfit ? "text-green-500" : "text-red-500"
            )}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring" }}
          >
            {formatCurrency(Math.abs(stats.profit), currency)}
          </motion.p>
        </motion.div>

        <div className="space-y-4 mb-4">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="flex items-center justify-between p-3 rounded-lg bg-card/50 backdrop-blur-sm"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/10">
                <DollarSign className="h-4 w-4 text-green-500" />
              </div>
              <span className="text-sm font-medium">{t("dashboard.profit.sales")}</span>
            </div>
            <span className="font-semibold text-green-500">
              {formatCurrency(stats.sales, currency)}
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="flex items-center justify-between p-3 rounded-lg bg-card/50 backdrop-blur-sm"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-500/10">
                <Receipt className="h-4 w-4 text-red-500" />
              </div>
              <span className="text-sm font-medium">{t("dashboard.profit.expenses")}</span>
            </div>
            <span className="font-semibold text-red-500">
              {formatCurrency(stats.expenses, currency)}
            </span>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-muted-foreground">
              {t("dashboard.profit.margin")}
            </span>
            <span
              className={cn(
                "font-semibold",
                isProfit ? "text-green-500" : "text-red-500"
              )}
            >
              {profitPercentage.toFixed(1)}%
            </span>
          </div>
          <Progress
            value={Math.abs(profitPercentage)}
            className={cn(
              "h-2",
              "[&>div]:transition-all",
              isProfit ? "[&>div]:bg-green-500" : "[&>div]:bg-red-500"
            )}
          />
        </motion.div>
      </Card>
    </motion.div>
  );
};
