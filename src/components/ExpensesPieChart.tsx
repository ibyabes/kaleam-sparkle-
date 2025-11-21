import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/hooks/useCurrency";

interface CategoryData {
  name: string;
  name_ar: string;
  value: number;
  color: string;
}

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export function ExpensesPieChart() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const [data, setData] = useState<CategoryData[]>([]);
  const [dateFrom, setDateFrom] = useState<Date>();
  const [dateTo, setDateTo] = useState<Date>();
  const [loading, setLoading] = useState(true);

  const isRTL = i18n.language === "ar";

  useEffect(() => {
    loadChartData();
  }, [dateFrom, dateTo]);

  const loadChartData = async () => {
    try {
      setLoading(true);

      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user?.id)
        .single();

      if (!profile) return;

      let query = supabase
        .from("expenses")
        .select(`
          amount,
          expense_category_id,
          accounts:expense_category_id (
            account_name,
            account_name_ar
          )
        `)
        .eq("organization_id", profile.organization_id)
        .eq("status", "approved");

      if (dateFrom) {
        query = query.gte("expense_date", dateFrom.toISOString().split("T")[0]);
      }
      if (dateTo) {
        query = query.lte("expense_date", dateTo.toISOString().split("T")[0]);
      }

      const { data: expenses, error } = await query;

      if (error) throw error;

      // Group by category
      const categoryMap = new Map<string, { name: string; name_ar: string; total: number }>();

      expenses?.forEach((expense: any) => {
        const categoryId = expense.expense_category_id;
        const category = expense.accounts;
        
        if (!categoryMap.has(categoryId)) {
          categoryMap.set(categoryId, {
            name: category.account_name,
            name_ar: category.account_name_ar,
            total: 0,
          });
        }
        
        const current = categoryMap.get(categoryId)!;
        current.total += Number(expense.amount);
      });

      // Convert to array and sort by total
      const chartData: CategoryData[] = Array.from(categoryMap.values())
        .map((item, index) => ({
          name: item.name,
          name_ar: item.name_ar,
          value: item.total,
          color: COLORS[index % COLORS.length],
        }))
        .sort((a, b) => b.value - a.value);

      setData(chartData);
    } catch (error) {
      console.error("Error loading chart data:", error);
    } finally {
      setLoading(false);
    }
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      return (
        <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
          <p className="font-semibold text-foreground">
            {isRTL ? item.name_ar : item.name}
          </p>
          <p className="text-sm text-muted-foreground">
            {formatCurrency(item.value)}
          </p>
          <p className="text-xs text-muted-foreground">
            {((item.value / data.reduce((sum, d) => sum + d.value, 0)) * 100).toFixed(1)}%
          </p>
        </div>
      );
    }
    return null;
  };

  const CustomLegend = ({ payload }: any) => {
    return (
      <div className="flex flex-wrap justify-center gap-4 mt-4">
        {payload?.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-sm text-foreground">
              {isRTL ? entry.payload.name_ar : entry.payload.name}
            </span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{t("accounting.expenses.charts.categoryDistribution")}</CardTitle>
          <div className="flex gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  {dateFrom ? format(dateFrom, "PPP", { locale: isRTL ? ar : undefined }) : t("accounting.expenses.filters.dateFrom")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={dateFrom}
                  onSelect={setDateFrom}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  {dateTo ? format(dateTo, "PPP", { locale: isRTL ? ar : undefined }) : t("accounting.expenses.filters.dateTo")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={dateTo}
                  onSelect={setDateTo}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            {(dateFrom || dateTo) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDateFrom(undefined);
                  setDateTo(undefined);
                }}
              >
                {t("common.clear")}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center h-[400px]">
            <div className="text-muted-foreground">{t("common.loading")}</div>
          </div>
        ) : data.length === 0 ? (
          <div className="flex items-center justify-center h-[400px]">
            <div className="text-center text-muted-foreground">
              <p>{t("accounting.expenses.charts.noData")}</p>
            </div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry) => {
                  const percent = ((entry.value / data.reduce((sum, d) => sum + d.value, 0)) * 100).toFixed(0);
                  return `${percent}%`;
                }}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend content={<CustomLegend />} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
