import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowUpCircle, ArrowDownCircle, Scale, FileText } from "lucide-react";
import { useCurrency } from "@/hooks/useCurrency";

interface TransactionsSummaryProps {
  totalDebit: number;
  totalCredit: number;
  totalCount: number;
}

export function TransactionsSummary({
  totalDebit,
  totalCredit,
  totalCount,
}: TransactionsSummaryProps) {
  const { t } = useTranslation();
  const { formatCurrency } = useCurrency();

  const difference = totalDebit - totalCredit;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Debit */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {t("accounting.transactions.totalDebit")}
              </p>
              <p className="text-2xl font-bold text-success mt-2">
                {formatCurrency(totalDebit)}
              </p>
            </div>
            <div className="p-3 rounded-full bg-success/10">
              <ArrowUpCircle className="w-6 h-6 text-success" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Total Credit */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {t("accounting.transactions.totalCredit")}
              </p>
              <p className="text-2xl font-bold text-destructive mt-2">
                {formatCurrency(totalCredit)}
              </p>
            </div>
            <div className="p-3 rounded-full bg-destructive/10">
              <ArrowDownCircle className="w-6 h-6 text-destructive" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Difference */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {t("accounting.transactions.difference")}
              </p>
              <p
                className={`text-2xl font-bold mt-2 ${
                  difference === 0
                    ? "text-muted-foreground"
                    : difference > 0
                    ? "text-success"
                    : "text-destructive"
                }`}
              >
                {formatCurrency(Math.abs(difference))}
              </p>
            </div>
            <div className="p-3 rounded-full bg-primary/10">
              <Scale className="w-6 h-6 text-primary" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Total Count */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {t("accounting.transactions.totalCount")}
              </p>
              <p className="text-2xl font-bold mt-2">{totalCount}</p>
            </div>
            <div className="p-3 rounded-full bg-muted">
              <FileText className="w-6 h-6" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
