import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Plus, Loader2, Filter } from "lucide-react";
import { useFeatureAccess } from "@/hooks/useFeatureAccess";
import { UpgradePrompt } from "@/components/UpgradePrompt";
import { ExpenseDialog } from "@/components/ExpenseDialog";
import { ExpensesTable } from "@/components/ExpensesTable";
import { ExpenseFilters, ExpenseFiltersType } from "@/components/ExpenseFilters";
import { ExpenseStats } from "@/components/ExpenseStats";
import { ExpensesPieChart } from "@/components/ExpensesPieChart";
import { useExpenses, useApproveExpense, useRejectExpense, useDeleteExpense } from "@/hooks/useExpenses";
import { Expense, ApprovalStatus } from "@/types";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

export default function Expenses() {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const { hasAccess, permissions, loading: accessLoading } = useFeatureAccess("accounting_system");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [filters, setFilters] = useState<ExpenseFiltersType>({});

  const approveMutation = useApproveExpense();
  const rejectMutation = useRejectExpense();
  const deleteMutation = useDeleteExpense();

  // Convert frontend filters to backend filters
  const backendFilters = useMemo(() => {
    const backendFilter: any = {};
    if (filters.categoryId && filters.categoryId !== "all") {
      backendFilter.categoryId = filters.categoryId;
    }
    if (filters.status && filters.status !== "all") {
      // Map frontend status to backend ApprovalStatus
      const statusMap: Record<string, ApprovalStatus> = {
        approved: ApprovalStatus.APPROVED,
        pending: ApprovalStatus.PENDING,
        rejected: ApprovalStatus.REJECTED,
        draft: ApprovalStatus.PENDING,
        pending_approval: ApprovalStatus.PENDING,
      };
      backendFilter.approvalStatus = statusMap[filters.status] || ApprovalStatus.PENDING;
    }
    if (filters.dateFrom) {
      backendFilter.dateFrom = filters.dateFrom.toISOString().split("T")[0];
    }
    if (filters.dateTo) {
      backendFilter.dateTo = filters.dateTo.toISOString().split("T")[0];
    }
    return backendFilter;
  }, [filters]);

  const { data: expenses = [], isLoading: loading } = useExpenses(backendFilters);

  // Calculate stats from expenses
  const stats = useMemo(() => {
    // Filter by search query if provided (client-side filtering)
    let filteredExpenses = expenses;
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filteredExpenses = expenses.filter((exp) =>
        exp.description?.toLowerCase().includes(searchLower) ||
        exp.referenceNumber?.toLowerCase().includes(searchLower)
      );
    }
    // Filter by amount range if provided (client-side filtering)
    if (filters.minAmount) {
      filteredExpenses = filteredExpenses.filter((exp) => Number(exp.amount) >= filters.minAmount!);
    }
    if (filters.maxAmount) {
      filteredExpenses = filteredExpenses.filter((exp) => Number(exp.amount) <= filters.maxAmount!);
    }

    const total = filteredExpenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0);
    const approved = filteredExpenses
      .filter((exp) => exp.approvalStatus === ApprovalStatus.APPROVED)
      .reduce((sum, exp) => sum + Number(exp.amount || 0), 0);
    const pending = filteredExpenses
      .filter((exp) => exp.approvalStatus === ApprovalStatus.PENDING)
      .reduce((sum, exp) => sum + Number(exp.amount || 0), 0);
    const count = filteredExpenses.length;

    return { total, approved, pending, count };
  }, [expenses, filters.search, filters.minAmount, filters.maxAmount]);

  const handleView = (id: string) => {
    setSelectedExpenseId(id);
    setDialogOpen(true);
  };

  const handleApprove = async (id: string) => {
    try {
      await approveMutation.mutateAsync(id);
      toast.success(t("accounting.expenses.messages.approveSuccess"));
    } catch (error: any) {
      console.error("Error approving expense:", error);
      toast.error(
        error?.response?.data?.message || error?.message || t("accounting.expenses.messages.approveError")
      );
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast.success(t("accounting.expenses.messages.deleteSuccess"));
    } catch (error: any) {
      console.error("Error deleting expense:", error);
      toast.error(
        error?.response?.data?.message || error?.message || t("accounting.expenses.messages.deleteError")
      );
    }
  };

  const handleFilterChange = (newFilters: ExpenseFiltersType) => {
    setFilters(newFilters);
  };

  const handleAddExpense = () => {
    setSelectedExpenseId(null);
    setDialogOpen(true);
  };

  if (accessLoading) {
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
    <div className="space-y-6 pb-20 md:pb-6">
        <div className="flex items-center justify-between">
          <PageHeader
            title={t("accounting.expenses.title")}
            subtitle={t("accounting.expenses.description")}
          />
          
          {/* Desktop Add Button */}
          {!isMobile && permissions.canCreate && (
            <Button 
              onClick={handleAddExpense}
              size="lg"
              className="shadow-lg"
            >
              <Plus className="w-5 h-5 mr-2" />
              {t("accounting.expenses.add")}
            </Button>
          )}
        </div>

        {/* Stats */}
        <ExpenseStats
          totalExpenses={stats.total}
          approvedExpenses={stats.approved}
          pendingExpenses={stats.pending}
          expenseCount={stats.count}
        />

        {/* Pie Chart */}
        <ExpensesPieChart />

        {/* Actions Bar */}
        <div className="flex items-center justify-between gap-4">
          <Collapsible open={filtersExpanded} onOpenChange={setFiltersExpanded}>
            <CollapsibleTrigger asChild>
              <Button variant="outline">
                <Filter className="w-4 h-4 mr-2" />
                {t("accounting.expenses.filters.title")}
              </Button>
            </CollapsibleTrigger>
          </Collapsible>
        </div>

        {/* Filters */}
        <Collapsible open={filtersExpanded} onOpenChange={setFiltersExpanded}>
          <CollapsibleContent>
            <ExpenseFilters onFilterChange={handleFilterChange} />
          </CollapsibleContent>
        </Collapsible>

        {/* Expenses Table */}
        <ExpensesTable
          expenses={expenses}
          loading={loading}
          canApprove={permissions.canApprove || false}
          canDelete={permissions.canDelete}
          onView={handleView}
          onApprove={handleApprove}
          onDelete={handleDelete}
        />

        {/* Expense Dialog */}
        <ExpenseDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          expenseId={selectedExpenseId}
          onSuccess={() => {
            // React Query will automatically refetch
          }}
        />

        {/* Floating Action Button (Mobile Only) */}
        {isMobile && permissions.canCreate && (
          <Button
            onClick={handleAddExpense}
            size="lg"
            className="fixed bottom-20 right-4 h-14 w-14 rounded-full shadow-2xl z-50 hover:scale-110 transition-transform"
          >
            <Plus className="w-6 h-6" />
          </Button>
        )}
      </div>
  );
}
