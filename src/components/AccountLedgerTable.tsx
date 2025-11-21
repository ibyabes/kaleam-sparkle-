import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useCurrency } from "@/hooks/useCurrency";
import { cn } from "@/lib/utils";

interface Account {
  id: string;
  account_code: string;
  account_name: string;
  account_name_ar: string;
  account_type: string;
}

interface Transaction {
  id: string;
  transaction_date: string;
  transaction_number: string;
  description: string;
  description_ar: string;
  debit_amount: number;
  credit_amount: number;
  status: string;
  transaction_type: string;
}

interface AccountLedgerTableProps {
  account: Account;
  transactions: Transaction[];
  openingBalance: number;
}

export function AccountLedgerTable({
  transactions,
  openingBalance,
}: AccountLedgerTableProps) {
  const { t, i18n } = useTranslation();
  const { formatCurrency } = useCurrency();
  const isRTL = i18n.language === "ar";

  // Calculate running balance
  let runningBalance = openingBalance;
  const ledgerRows = transactions.map((tx) => {
    runningBalance = runningBalance + tx.debit_amount - tx.credit_amount;
    return { ...tx, balance: runningBalance };
  });

  const totalDebit = transactions.reduce((sum, tx) => sum + tx.debit_amount, 0);
  const totalCredit = transactions.reduce((sum, tx) => sum + tx.credit_amount, 0);
  const finalBalance = openingBalance + totalDebit - totalCredit;

  const getTransactionTypeLabel = (type: string) => {
    const types: Record<string, string> = {
      invoice_payment: t("accounting.transactions.types.invoice_payment"),
      expense: t("accounting.transactions.types.expense"),
      adjustment: t("accounting.transactions.types.adjustment"),
      opening_balance: t("accounting.transactions.types.opening_balance"),
      transfer: t("accounting.transactions.types.transfer"),
    };
    return types[type] || type;
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive"> = {
      approved: "default",
      pending: "secondary",
      draft: "secondary",
      rejected: "destructive",
    };
    return (
      <Badge variant={variants[status] || "secondary"}>
        {t(`accounting.transactions.status.${status}`)}
      </Badge>
    );
  };

  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <Table className="border-collapse">
          <TableHeader>
            <TableRow className="bg-primary/10 border-2 border-primary/20">
              <TableHead className="border border-border font-bold text-center">
                {t("accounting.ledger.date")}
              </TableHead>
              <TableHead className="border border-border font-bold text-center">
                {t("accounting.ledger.transactionNumber")}
              </TableHead>
              <TableHead className="border border-border font-bold text-center">
                {t("accounting.ledger.type")}
              </TableHead>
              <TableHead className="border border-border font-bold">
                {t("accounting.ledger.description")}
              </TableHead>
              <TableHead className="border border-border font-bold text-center">
                {t("accounting.ledger.status")}
              </TableHead>
              <TableHead className="border border-border font-bold text-right">
                {t("accounting.ledger.debit")}
              </TableHead>
              <TableHead className="border border-border font-bold text-right">
                {t("accounting.ledger.credit")}
              </TableHead>
              <TableHead className="border border-border font-bold text-right">
                {t("accounting.ledger.balance")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {/* Opening Balance Row */}
            <TableRow className="bg-muted/50 font-semibold">
              <TableCell className="border border-border text-center">-</TableCell>
              <TableCell className="border border-border text-center">-</TableCell>
              <TableCell className="border border-border text-center">
                {t("accounting.ledger.openingBalance")}
              </TableCell>
              <TableCell className="border border-border">
                {t("accounting.ledger.openingBalance")}
              </TableCell>
              <TableCell className="border border-border text-center">-</TableCell>
              <TableCell className="border border-border text-right">-</TableCell>
              <TableCell className="border border-border text-right">-</TableCell>
              <TableCell className="border border-border text-right font-mono">
                {formatCurrency(openingBalance)}
              </TableCell>
            </TableRow>

            {/* Transaction Rows */}
            {ledgerRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  {t("accounting.ledger.noTransactions")}
                </TableCell>
              </TableRow>
            ) : (
              ledgerRows.map((row, index) => (
                <TableRow
                  key={row.id}
                  className={cn(
                    "border border-border",
                    index % 2 === 0 ? "bg-background" : "bg-muted/30"
                  )}
                >
                  <TableCell className="border border-border text-center text-sm">
                    {format(new Date(row.transaction_date), "dd/MM/yyyy", {
                      locale: isRTL ? ar : enUS,
                    })}
                  </TableCell>
                  <TableCell className="border border-border text-center font-mono text-sm">
                    {row.transaction_number}
                  </TableCell>
                  <TableCell className="border border-border text-center text-sm">
                    {getTransactionTypeLabel(row.transaction_type)}
                  </TableCell>
                  <TableCell className="border border-border text-sm">
                    {isRTL ? row.description_ar || row.description : row.description}
                  </TableCell>
                  <TableCell className="border border-border text-center">
                    {getStatusBadge(row.status)}
                  </TableCell>
                  <TableCell className="border border-border text-right font-mono text-sm text-green-600">
                    {row.debit_amount > 0 ? formatCurrency(row.debit_amount) : "-"}
                  </TableCell>
                  <TableCell className="border border-border text-right font-mono text-sm text-red-600">
                    {row.credit_amount > 0 ? formatCurrency(row.credit_amount) : "-"}
                  </TableCell>
                  <TableCell className="border border-border text-right font-mono text-sm font-semibold">
                    {formatCurrency(row.balance)}
                  </TableCell>
                </TableRow>
              ))
            )}

            {/* Totals Row */}
            <TableRow className="bg-primary/10 font-bold border-2 border-primary/20">
              <TableCell colSpan={5} className="border border-border text-center">
                {t("accounting.ledger.totals")}
              </TableCell>
              <TableCell className="border border-border text-right font-mono text-green-600">
                {formatCurrency(totalDebit)}
              </TableCell>
              <TableCell className="border border-border text-right font-mono text-red-600">
                {formatCurrency(totalCredit)}
              </TableCell>
              <TableCell className="border border-border text-right font-mono text-primary">
                {formatCurrency(finalBalance)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
