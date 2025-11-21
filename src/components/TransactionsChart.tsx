import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { useCurrency } from "@/hooks/useCurrency";

interface TransactionTypeData {
  type: string;
  count: number;
  amount: number;
}

interface AccountData {
  accountName: string;
  amount: number;
}

interface TransactionsChartProps {
  typeData: TransactionTypeData[];
  accountData: AccountData[];
}

export function TransactionsChart({
  typeData,
  accountData,
}: TransactionsChartProps) {
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();
  const isRTL = i18n.language === "ar";

  const COLORS = [
    "hsl(var(--primary))",
    "hsl(var(--success))",
    "hsl(var(--destructive))",
    "hsl(var(--warning))",
    "hsl(var(--info))",
  ];

  const pieData = typeData.map((item, index) => ({
    name: t(`accounting.transactions.types.${item.type}`),
    value: item.count,
    amount: item.amount,
    fill: COLORS[index % COLORS.length],
  }));

  const barData = accountData.slice(0, 5).map((item) => ({
    name: item.accountName,
    amount: item.amount,
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Pie Chart - Distribution by Type */}
      <Card>
        <CardHeader>
          <CardTitle>
            {t("accounting.transactions.chart.distribution")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) =>
                  `${name}: ${(percent * 100).toFixed(0)}%`
                }
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: any, name: any, props: any) => [
                  `${value} ${t("accounting.transactions.transaction")}`,
                  props.payload.name,
                ]}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Bar Chart - Top Accounts */}
      <Card>
        <CardHeader>
          <CardTitle>{t("accounting.transactions.chart.byAccount")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barData} layout={isRTL ? "horizontal" : "vertical"}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                type={isRTL ? "number" : "category"}
                dataKey={isRTL ? "amount" : "name"}
              />
              <YAxis
                type={isRTL ? "category" : "number"}
                dataKey={isRTL ? "name" : "amount"}
              />
              <Tooltip
                formatter={(value: any) => `${value} ${currency.symbol}`}
              />
              <Bar dataKey="amount" fill="hsl(var(--primary))" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
