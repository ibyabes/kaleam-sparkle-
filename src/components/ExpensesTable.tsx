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
import { Receipt, CheckCircle2, Trash2, AlertCircle, ExternalLink, Eye } from "lucide-react";
import { cn } from "@/lib/utils";

interface Expense {
  id: string;
  expense_number: string;
  expense_date: string;
  amount: number;
  description: string;
  description_ar?: string;
  status: string;
  vendor_name?: string;
  payment_method: string;
  receipt_url?: string;
  accounts: {
    account_name: string;
    account_name_ar: string;
  };
}

interface ExpensesTableProps {
  expenses: Expense[];
  loading: boolean;
  canApprove: boolean;
  canDelete: boolean;
  onView: (id: string) => void;
  onApprove: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ExpensesTable({
  expenses,
  loading,
  canApprove,
  canDelete,
  onView,
  onApprove,
  onDelete,
}: ExpensesTableProps) {
  const { t, i18n } = useTranslation();
  const { formatCurrency } = useCurrency();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [approveId, setApproveId] = useState<string | null>(null);

  const isRTL = i18n.language === "ar";

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      draft: "outline",
      pending: "secondary",
      pending_approval: "secondary",
      approved: "default",
      rejected: "destructive",
      paid: "default",
    };

    return (
      <Badge variant={variants[status] || "default"}>
        {t(`accounting.expenses.status.${status}`)}
      </Badge>
    );
  };

  const getPaymentMethodLabel = (method: string) => {
    return t(`accounting.expenses.paymentMethods.${method}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (expenses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <AlertCircle className="w-12 h-12 mb-4" />
        <p>{t("accounting.expenses.noData")}</p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("accounting.expenses.table.expenseNumber")}</TableHead>
              <TableHead>{t("accounting.expenses.table.date")}</TableHead>
              <TableHead>{t("accounting.expenses.table.category")}</TableHead>
              <TableHead>{t("accounting.expenses.table.description")}</TableHead>
              <TableHead className="text-right">{t("accounting.expenses.table.amount")}</TableHead>
              <TableHead>{t("accounting.expenses.table.paymentMethod")}</TableHead>
              <TableHead>{t("accounting.expenses.table.status")}</TableHead>
              <TableHead className="text-center">{t("accounting.expenses.table.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((expense) => (
              <TableRow key={expense.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-muted-foreground" />
                    {expense.expense_number}
                  </div>
                </TableCell>
                <TableCell>
                  {format(new Date(expense.expense_date), "dd MMM yyyy", {
                    locale: isRTL ? ar : enUS,
                  })}
                </TableCell>
                <TableCell>
                  {isRTL
                    ? expense.accounts.account_name_ar
                    : expense.accounts.account_name}
                </TableCell>
                <TableCell>
                  <div className="max-w-xs truncate">
                    {isRTL && expense.description_ar
                      ? expense.description_ar
                      : expense.description}
                  </div>
                  {expense.vendor_name && (
                    <div className="text-xs text-muted-foreground mt-1">
                      {expense.vendor_name}
                    </div>
                  )}
                </TableCell>
                <TableCell className="text-right font-semibold">
                  {formatCurrency(expense.amount)}
                </TableCell>
                <TableCell>{getPaymentMethodLabel(expense.payment_method)}</TableCell>
                <TableCell>{getStatusBadge(expense.status)}</TableCell>
                <TableCell>
                  <div className="flex items-center justify-center gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onView(expense.id)}
                      title={t("accounting.expenses.actions.view")}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>

                    {expense.receipt_url && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => window.open(expense.receipt_url, "_blank")}
                        title={t("accounting.expenses.table.viewReceipt")}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    )}

                    {canApprove && expense.status === "draft" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setApproveId(expense.id)}
                        title={t("accounting.expenses.actions.approve")}
                      >
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                      </Button>
                    )}

                    {canDelete &&
                      (expense.status === "draft" || expense.status === "rejected") && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteId(expense.id)}
                          title={t("accounting.expenses.actions.delete")}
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

      {/* Approve Confirmation Dialog */}
      <AlertDialog open={!!approveId} onOpenChange={() => setApproveId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("accounting.expenses.actions.approveTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("accounting.expenses.actions.confirmApprove")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (approveId) {
                  onApprove(approveId);
                  setApproveId(null);
                }
              }}
            >
              {t("accounting.expenses.actions.approve")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("accounting.expenses.actions.deleteTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("accounting.expenses.actions.confirmDelete")}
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
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
