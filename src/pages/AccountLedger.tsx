import { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Printer, FileDown, Loader2 } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { useCurrency } from "@/hooks/useCurrency";
import { AccountLedgerTable } from "@/components/AccountLedgerTable";
import { AccountLedgerFilters } from "@/components/AccountLedgerFilters";
import { format } from "date-fns";
import * as XLSX from "xlsx";
import { useAccount, useLedgerForAccount, useAccountBalance } from "@/hooks/useAccounts";
import { Account, LedgerEntry } from "@/types";

interface LedgerFilters {
  dateFrom?: Date;
  dateTo?: Date;
  transactionType?: string;
  status?: string;
}

export default function AccountLedger() {
  const { accountId } = useParams<{ accountId: string }>();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { formatCurrency } = useCurrency();
  const isRTL = i18n.language === "ar";

  const [filters, setFilters] = useState<LedgerFilters>({});

  // Fetch account
  const { data: account, isLoading: accountLoading } = useAccount(accountId || null);

  // Fetch ledger entries with filters
  const ledgerFilters = useMemo(() => ({
    dateFrom: filters.dateFrom?.toISOString().split("T")[0],
    dateTo: filters.dateTo?.toISOString().split("T")[0],
  }), [filters.dateFrom, filters.dateTo]);

  const { data: ledgerEntries = [], isLoading: ledgerLoading } = useLedgerForAccount(accountId || null, ledgerFilters);

  // Get account balance (for opening balance calculation)
  const { data: balanceData } = useAccountBalance(accountId || null);

  const loading = accountLoading || ledgerLoading;

  // Convert LedgerEntry to Transaction format for compatibility with AccountLedgerTable
  const transactions = useMemo(() => {
    return ledgerEntries.map((entry) => ({
      id: entry.id,
      transaction_date: entry.journalEntry?.entryDate || entry.createdAt,
      transaction_number: entry.journalEntry?.id.substring(0, 8) || "",
      description: entry.journalEntry?.description || "",
      description_ar: entry.journalEntry?.description || "",
      debit_amount: typeof entry.debit === 'string' ? parseFloat(entry.debit) : entry.debit,
      credit_amount: typeof entry.credit === 'string' ? parseFloat(entry.credit) : entry.credit,
      status: "approved", // Ledger entries are always approved
      transaction_type: entry.journalEntry?.referenceType || "manual",
      journalEntry: entry.journalEntry,
    }));
  }, [ledgerEntries]);

  const calculateSummary = () => {
    // Opening balance is calculated from balance before the filter date range
    // For now, use 0 as opening balance (can be enhanced later)
    const openingBalance = 0;
    const totalDebit = transactions.reduce((sum, tx) => sum + (tx.debit_amount || 0), 0);
    const totalCredit = transactions.reduce((sum, tx) => sum + (tx.credit_amount || 0), 0);
    const closingBalance = openingBalance + totalDebit - totalCredit;

    return { openingBalance, totalDebit, totalCredit, closingBalance };
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    if (!account) return;

    try {
      const summary = calculateSummary();
      
      // إنشاء workbook جديد
      const wb = XLSX.utils.book_new();
      
      // إعداد البيانات للتصدير
      const data: any[] = [];
      
      // إضافة عنوان الحساب
      data.push([t("accounting.ledger.title")]);
      data.push([`${t("accounting.ledger.accountName")}: ${account.name}`]);
      data.push([`${t("accounting.ledger.accountCode")}: ${account.code}`]);
      data.push([`${t("accounting.ledger.accountType")}: ${account.type}`]);
      data.push([]); // سطر فارغ
      
      // إضافة ملخص الأرصدة
      data.push([t("accounting.ledger.summary")]);
      data.push([t("accounting.ledger.openingBalance"), formatCurrency(summary.openingBalance)]);
      data.push([t("accounting.ledger.totalDebit"), formatCurrency(summary.totalDebit)]);
      data.push([t("accounting.ledger.totalCredit"), formatCurrency(summary.totalCredit)]);
      data.push([t("accounting.ledger.closingBalance"), formatCurrency(summary.closingBalance)]);
      data.push([]); // سطر فارغ
      
      // إضافة رأس الجدول
      data.push([
        t("accounting.ledger.date"),
        t("accounting.ledger.transactionNumber"),
        t("accounting.ledger.type"),
        t("accounting.ledger.description"),
        t("accounting.ledger.status"),
        t("accounting.ledger.debit"),
        t("accounting.ledger.credit"),
        t("accounting.ledger.balance")
      ]);
      
      // إضافة الرصيد الافتتاحي
      data.push([
        "",
        "",
        "",
        t("accounting.ledger.openingBalance"),
        "",
        "",
        "",
        formatCurrency(summary.openingBalance)
      ]);
      
      // إضافة المعاملات مع حساب الرصيد الجاري
      let runningBalance = summary.openingBalance;
      transactions.forEach(tx => {
        runningBalance = runningBalance + tx.debit_amount - tx.credit_amount;
        
        const typeLabel = 
          tx.transaction_type === "invoice" ? t("accounting.ledger.types.invoice") || "Invoice" :
          tx.transaction_type === "payment" ? t("accounting.ledger.types.payment") || "Payment" :
          tx.transaction_type === "manual" ? t("accounting.ledger.types.manual") || "Manual" :
          tx.transaction_type;
        
        data.push([
          format(new Date(tx.transaction_date), "yyyy-MM-dd"),
          tx.transaction_number,
          typeLabel,
          tx.description,
          t("accounting.ledger.statuses.approved") || "Approved",
          tx.debit_amount > 0 ? tx.debit_amount.toFixed(2) : "",
          tx.credit_amount > 0 ? tx.credit_amount.toFixed(2) : "",
          runningBalance.toFixed(2)
        ]);
      });
      
      // إضافة سطر المجاميع
      data.push([
        "",
        "",
        "",
        t("accounting.ledger.totals"),
        "",
        summary.totalDebit.toFixed(2),
        summary.totalCredit.toFixed(2),
        summary.closingBalance.toFixed(2)
      ]);
      
      // إنشاء worksheet
      const ws = XLSX.utils.aoa_to_sheet(data);
      
      // تطبيق عرض الأعمدة
      ws['!cols'] = [
        { wch: 12 }, // التاريخ
        { wch: 20 }, // رقم المعاملة
        { wch: 15 }, // النوع
        { wch: 30 }, // الوصف
        { wch: 12 }, // الحالة
        { wch: 15 }, // المدين
        { wch: 15 }, // الدائن
        { wch: 15 }  // الرصيد
      ];
      
      // إضافة worksheet إلى workbook
      XLSX.utils.book_append_sheet(wb, ws, t("accounting.ledger.title"));
      
      // تصدير الملف
      const fileName = `${account.code}_${account.name}_${format(new Date(), "yyyy-MM-dd")}.xlsx`;
      XLSX.writeFile(wb, fileName);
      
      toast.success(t("accounting.ledger.exportSuccess") || "تم التصدير بنجاح");
    } catch (error) {
      console.error("Export error:", error);
      toast.error(t("accounting.ledger.exportError") || "حدث خطأ أثناء التصدير");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!account) {
    return (
      <div className="flex items-center justify-center h-96">
        <p>{t("accounting.ledger.error.notFound") || "Account not found"}</p>
      </div>
    );
  }

  const summary = calculateSummary();

  return (
    <div className="space-y-4 sm:space-y-6 px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-start">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate("/accounts")}
              className="no-print"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">
                {t("accounting.ledger.title")}
              </h1>
              <p className="text-muted-foreground">
                {account.code} - {account.name}
              </p>
            </div>
          </div>
          <div className="flex gap-2 no-print">
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" />
              {t("common.print")}
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <FileDown className="h-4 w-4 mr-2" />
              {t("common.export")}
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("accounting.ledger.openingBalance")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{formatCurrency(summary.openingBalance)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("accounting.ledger.totalDebit")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(summary.totalDebit)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("accounting.ledger.totalCredit")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-red-600">{formatCurrency(summary.totalCredit)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("accounting.ledger.closingBalance")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-primary">{formatCurrency(summary.closingBalance)}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="no-print">
          <AccountLedgerFilters
            filters={filters}
            onFiltersChange={setFilters}
            onReset={() => setFilters({})}
          />
        </div>

        {/* Ledger Table */}
        <AccountLedgerTable
          account={{
            id: account.id,
            account_code: account.code,
            account_name: account.name,
            account_name_ar: account.name,
            account_type: account.type,
          }}
          transactions={transactions}
          openingBalance={summary.openingBalance}
        />
      </div>
  );
}
