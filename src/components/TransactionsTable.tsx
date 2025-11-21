import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowUpCircle,
  ArrowDownCircle,
  CheckCircle2,
  Trash2,
  ExternalLink,
  AlertCircle,
  FileText,
  Receipt,
  Link2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useCurrency } from "@/hooks/useCurrency";
import { format } from "date-fns";
import { ar, enUS } from "date-fns/locale";

interface Transaction {
  id: string;
  transaction_number: string;
  transaction_date: string;
  transaction_type: string;
  account_id: string;
  debit_amount: number;
  credit_amount: number;
  description: string;
  description_ar?: string;
  reference_type?: string;
  reference_id?: string;
  status: string;
  created_by?: string;
  accounts: {
    account_name: string;
    account_name_ar: string;
    account_code: string;
  };
}

interface TransactionsTableProps {
  transactions: Transaction[];
  loading: boolean;
  canApprove: boolean;
  canDelete: boolean;
  onApprove: (id: string) => void;
  onDelete: (id: string) => void;
}

export function TransactionsTable({
  transactions,
  loading,
  canApprove,
  canDelete,
  onApprove,
  onDelete,
}: TransactionsTableProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { formatCurrency } = useCurrency();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "invoice_payment":
        return <FileText className="w-4 h-4" />;
      case "expense":
        return <Receipt className="w-4 h-4" />;
      default:
        return <ArrowUpCircle className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      draft: "outline",
      pending: "secondary",
      approved: "default",
      rejected: "destructive",
    };

    return (
      <Badge variant={variants[status] || "default"}>
        {t(`accounting.transactions.statuses.${status}`)}
      </Badge>
    );
  };

  const handleViewReference = (type: string, id: string) => {
    if (type === "invoice") {
      navigate(`/invoice/${id}`);
    } else if (type === "payment") {
      navigate(`/invoice`);
    }
  };

  const isRTL = i18n.language === "ar";

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <AlertCircle className="w-12 h-12 mb-4" />
        <p>{t("accounting.transactions.noData")}</p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("accounting.transactions.transactionNumber")}</TableHead>
              <TableHead>{t("accounting.transactions.transactionDate")}</TableHead>
              <TableHead>{t("accounting.transactions.transactionType")}</TableHead>
              <TableHead>{t("accounting.transactions.account")}</TableHead>
              <TableHead className="text-right">{t("accounting.transactions.debit")}</TableHead>
              <TableHead className="text-right">{t("accounting.transactions.credit")}</TableHead>
              <TableHead>{t("accounting.transactions.description")}</TableHead>
              <TableHead>{t("accounting.transactions.status")}</TableHead>
              <TableHead className="text-right">{t("common.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((transaction) => (
              <TableRow key={transaction.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    {getTransactionIcon(transaction.transaction_type)}
                    {transaction.transaction_number}
                  </div>
                </TableCell>
                <TableCell>
                  {format(new Date(transaction.transaction_date), "dd/MM/yyyy", {
                    locale: isRTL ? ar : enUS
                  })}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2 flex-wrap">
                    {t(`accounting.transactions.types.${transaction.transaction_type}`)}
                    {transaction.reference_type === "transfer_pair" && (
                      <Badge variant="outline" className="text-xs">
                        <Link2 className="h-3 w-3 mr-1" />
                        {t("accounting.transactions.transferPair")}
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-medium">
                      {isRTL
                        ? transaction.accounts.account_name_ar
                        : transaction.accounts.account_name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {transaction.accounts.account_code}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  {transaction.debit_amount > 0 && (
                    <span className="text-success font-medium flex items-center justify-end gap-1">
                      <ArrowUpCircle className="w-4 h-4" />
                      {formatCurrency(transaction.debit_amount)}
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {transaction.credit_amount > 0 && (
                    <span className="text-destructive font-medium flex items-center justify-end gap-1">
                      <ArrowDownCircle className="w-4 h-4" />
                      {formatCurrency(transaction.credit_amount)}
                    </span>
                  )}
                </TableCell>
                <TableCell className="max-w-xs truncate">
                  {isRTL && transaction.description_ar
                    ? transaction.description_ar
                    : transaction.description}
                </TableCell>
                <TableCell>{getStatusBadge(transaction.status)}</TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-2">
                    {transaction.reference_id && transaction.reference_type && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          handleViewReference(
                            transaction.reference_type!,
                            transaction.reference_id!
                          )
                        }
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    )}
                    {canApprove && transaction.status === "pending" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onApprove(transaction.id)}
                      >
                        <CheckCircle2 className="w-4 h-4 text-success" />
                      </Button>
                    )}
                    {canDelete && transaction.status === "draft" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteId(transaction.id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.confirmDelete")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("accounting.transactions.deleteConfirm")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteId) {
                  onDelete(deleteId);
                  setDeleteId(null);
                }
              }}
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
