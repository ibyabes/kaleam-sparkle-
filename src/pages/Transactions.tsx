import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Plus, Loader2, Download } from "lucide-react";
import { useFeatureAccess } from "@/hooks/useFeatureAccess";
import { UpgradePrompt } from "@/components/UpgradePrompt";
import { TransactionsTable } from "@/components/TransactionsTable";
import {
  TransactionFilters,
  type TransactionFilters as FilterType,
} from "@/components/TransactionFilters";
import { ManualTransactionDialog } from "@/components/ManualTransactionDialog";
import { TransactionsSummary } from "@/components/TransactionsSummary";
import { TransactionsChart } from "@/components/TransactionsChart";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAccounts, useJournalEntries, useCreateJournalEntry } from "@/hooks/useAccounts";
import { accountsApi } from "@/api/accountsApi";
import { useAuthStore } from "@/stores/useAuthStore";
import { ReferenceType } from "@/types";

export default function Transactions() {
  const { t } = useTranslation();
  const { hasAccess, permissions, loading: permissionsLoading } =
    useFeatureAccess("accounting_system");
  const queryClient = useQueryClient();
  const { organizationId } = useAuthStore();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [filters, setFilters] = useState<FilterType>({
    types: [],
    statuses: [],
  });

  // Fetch accounts for filters and dialog
  const { data: accounts = [] } = useAccounts();

  // Fetch journal entries with filters
  const journalFilters = useMemo(() => {
    const f: any = {};
    if (filters.dateFrom) {
      f.dateFrom = filters.dateFrom.toISOString().split("T")[0];
    }
    if (filters.dateTo) {
      f.dateTo = filters.dateTo.toISOString().split("T")[0];
    }
    if (filters.types.length > 0) {
      // Map old transaction types to reference types
      const typeMap: Record<string, ReferenceType> = {
        invoice: ReferenceType.INVOICE,
        payment: ReferenceType.PAYMENT,
        manual: ReferenceType.MANUAL,
      };
      const refType = typeMap[filters.types[0]];
      if (refType) f.referenceType = refType;
    }
    return f;
  }, [filters]);

  const { data: journalEntries = [], isLoading } = useJournalEntries(journalFilters);

  // Transform journal entries to transaction format for compatibility
  const transactionsData = useMemo(() => {
    let transactions: any[] = [];

    journalEntries.forEach((entry) => {
      entry.ledgerEntries?.forEach((ledger) => {
        transactions.push({
          id: ledger.id,
          transaction_date: entry.entryDate,
          transaction_number: entry.id.substring(0, 8),
          description: entry.description || "",
          description_ar: entry.description || "",
          debit_amount: typeof ledger.debit === 'string' ? parseFloat(ledger.debit) : ledger.debit,
          credit_amount: typeof ledger.credit === 'string' ? parseFloat(ledger.credit) : ledger.credit,
          status: "approved",
          transaction_type: entry.referenceType,
          account_id: ledger.accountId,
          accounts: {
            account_name: ledger.account?.name || "",
            account_name_ar: ledger.account?.name || "",
            account_code: ledger.account?.code || "",
          },
        });
      });
    });

    // Apply client-side filters
    if (filters.accountId) {
      transactions = transactions.filter(t => t.account_id === filters.accountId);
    }
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      transactions = transactions.filter(t =>
        t.description?.toLowerCase().includes(searchLower)
      );
    }
    if (filters.amountFrom) {
      transactions = transactions.filter(t =>
        t.debit_amount >= filters.amountFrom! || t.credit_amount >= filters.amountFrom!
      );
    }

    // Calculate summary
    const totalDebit = transactions.reduce((sum, t) => sum + (t.debit_amount || 0), 0);
    const totalCredit = transactions.reduce((sum, t) => sum + (t.credit_amount || 0), 0);

    // Calculate chart data
    const typeMap = new Map();
    const accountMap = new Map();

    transactions.forEach((transaction) => {
      // Type data
      const type = transaction.transaction_type;
      if (!typeMap.has(type)) {
        typeMap.set(type, { type, count: 0, amount: 0 });
      }
      const typeData = typeMap.get(type);
      typeData.count++;
      typeData.amount += Number(transaction.debit_amount || transaction.credit_amount);

      // Account data
      const accountName = transaction.accounts?.account_name || "";
      if (accountName && !accountMap.has(accountName)) {
        accountMap.set(accountName, { accountName, amount: 0 });
      }
      if (accountName) {
        const accountData = accountMap.get(accountName);
        accountData.amount += Number(transaction.debit_amount || transaction.credit_amount);
      }
    });

    return {
      transactions,
      summary: {
        totalDebit,
        totalCredit,
        totalCount: transactions.length,
      },
      chartData: {
        typeData: Array.from(typeMap.values()),
        accountData: Array.from(accountMap.values()).sort(
          (a, b) => b.amount - a.amount
        ),
      },
    };
  }, [journalEntries, filters.accountId, filters.search, filters.amountFrom]);

  // Create manual journal entry
  const createMutation = useCreateJournalEntry();

  const handleResetFilters = () => {
    setFilters({
      types: [],
      statuses: [],
    });
  };

  if (permissionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <UpgradePrompt
        feature="accounting_system"
        featureName={t("accounting.upgrade.title")}
        description={t("accounting.upgrade.description")}
      />
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
        <PageHeader
          title={t("accounting.transactions.title")}
          subtitle={t("accounting.transactions.description")}
        />

        {/* Summary Cards */}
        {transactionsData?.summary && (
          <TransactionsSummary {...transactionsData.summary} />
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2">
          {permissions.canCreate && (
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              {t("accounting.transactions.addManual")}
            </Button>
          )}
        </div>

        {/* Filters */}
        <TransactionFilters
          filters={filters}
          accounts={accounts}
          onFiltersChange={setFilters}
          onReset={handleResetFilters}
        />

        {/* Transactions Table */}
        <TransactionsTable
          transactions={transactionsData?.transactions || []}
          loading={isLoading}
          canApprove={false}
          canDelete={false}
          onApprove={() => {}}
          onDelete={() => {}}
        />

        {/* Charts */}
        {transactionsData?.chartData &&
          transactionsData.chartData.typeData.length > 0 && (
            <TransactionsChart {...transactionsData.chartData} />
          )}

        {/* Manual Transaction Dialog */}
        <ManualTransactionDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          accounts={accounts}
          onSubmit={async (data) => {
            try {
              // Convert old transaction format to journal entry format
              const ledgerEntries: Array<{ accountId: string; debit: number; credit: number }> = [];

              if (data.transaction_type === "opening_balance" && data.account_id) {
                // Opening balance: single entry
                ledgerEntries.push({
                  accountId: data.account_id,
                  debit: data.balance_type === "debit" ? data.amount : 0,
                  credit: data.balance_type === "credit" ? data.amount : 0,
                });
              } else if ((data.transaction_type === "transfer" || data.transaction_type === "adjustment") && data.from_account_id && data.to_account_id) {
                // Transfer/Adjustment: two entries (balanced)
                ledgerEntries.push({
                  accountId: data.from_account_id,
                  debit: 0,
                  credit: data.amount,
                });
                ledgerEntries.push({
                  accountId: data.to_account_id,
                  debit: data.amount,
                  credit: 0,
                });
              }

              if (ledgerEntries.length === 0) {
                toast.error("Invalid transaction data");
                return;
              }

              await createMutation.mutateAsync({
                referenceType: ReferenceType.MANUAL,
                description: data.description || undefined,
                entryDate: data.transaction_date.toISOString().split("T")[0],
                ledgerEntries,
              });

              toast.success(t("accounting.transactions.success.created") || "Transaction created successfully");
              setDialogOpen(false);
            } catch (error: any) {
              console.error("Error creating transaction:", error);
              toast.error(error?.response?.data?.message || error?.message || t("accounting.transactions.error.create") || "Failed to create transaction");
            }
          }}
          loading={createMutation.isPending}
        />
      </div>
  );
}
