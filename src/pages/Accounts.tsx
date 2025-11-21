import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Loader2, Download } from "lucide-react";
import { useFeatureAccess } from "@/hooks/useFeatureAccess";
import { UpgradePrompt } from "@/components/UpgradePrompt";
import { AccountsTable } from "@/components/AccountsTable";
import { AccountDialog } from "@/components/AccountDialog";
import { AccountFilters } from "@/components/AccountFilters";
import { useAccounts } from "@/hooks/useAccounts";
import { useAuthStore } from "@/stores/useAuthStore";
import { Account, AccountType } from "@/types";
import { toast } from "sonner";
import { useCurrency } from "@/hooks/useCurrency";
import { accountsApi } from "@/api/accountsApi";

export default function Accounts() {
  const { t } = useTranslation();
  const { organizationId } = useAuthStore();
  const { formatCurrency } = useCurrency();
  const { hasAccess, permissions, loading: accessLoading } = useFeatureAccess("accounting_system");
  
  const { data: accounts = [], isLoading: loading } = useAccounts();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [initializingAccounts, setInitializingAccounts] = useState(false);
  const [accountBalances, setAccountBalances] = useState<Map<string, number>>(new Map());
  
  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [accountTypeFilter, setAccountTypeFilter] = useState("all");

  // Load balances for all leaf accounts
  useEffect(() => {
    const loadBalances = async () => {
      const balances = new Map<string, number>();
      
      // Get all leaf accounts (accounts without children)
      const getAllLeafAccounts = (accs: Account[]): Account[] => {
        const leafs: Account[] = [];
        accs.forEach(acc => {
          if (!acc.children || acc.children.length === 0) {
            leafs.push(acc);
          } else {
            leafs.push(...getAllLeafAccounts(acc.children));
          }
        });
        return leafs;
      };

      const leafAccounts = getAllLeafAccounts(accounts);
      
      // Load balances for all leaf accounts in parallel
      const balancePromises = leafAccounts.map(async (account) => {
        try {
          const result = await accountsApi.getAccountBalance(account.id);
          balances.set(account.id, result.balance);
        } catch (error) {
          console.error(`Error loading balance for account ${account.id}:`, error);
          balances.set(account.id, 0);
        }
      });

      await Promise.all(balancePromises);
      setAccountBalances(balances);
    };

    if (accounts.length > 0) {
      loadBalances();
    }
  }, [accounts]);

  const handleEdit = (account: Account) => {
    setSelectedAccount(account);
    setDialogOpen(true);
  };

  const handleAddNew = () => {
    setSelectedAccount(null);
    setDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setSelectedAccount(null);
  };

  const handleSuccess = () => {
    // React Query will automatically refetch
  };

  const handleExport = () => {
    // TODO: Implement export functionality
    toast.info("Export feature coming soon");
  };

  const handleInitializeAccounts = async () => {
    setInitializingAccounts(true);
    try {
      await accountsApi.initializeDefaultAccounts();
      toast.success(t("accounting.accounts.initialized") || "Default accounts initialized successfully");
      // React Query will automatically refetch accounts
    } catch (error: any) {
      console.error("Error initializing accounts:", error);
      toast.error(
        error?.response?.data?.message || error?.message || t("accounting.accounts.error.initialize")
      );
    } finally {
      setInitializingAccounts(false);
    }
  };

  // Filter accounts
  const filteredAccounts = useMemo(() => {
    return accounts.filter((account) => {
      const matchesSearch =
        account.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        account.name.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType = accountTypeFilter === "all" || account.type === accountTypeFilter;

      return matchesSearch && matchesType;
    });
  }, [accounts, searchQuery, accountTypeFilter]);

  // Calculate totals by type using account balances
  const totalsByType = useMemo(() => {
    const calculateAccountBalance = (account: Account): number => {
      // If account has children, sum their balances
      if (account.children && account.children.length > 0) {
        return account.children.reduce((sum, child) => {
          return sum + calculateAccountBalance(child);
        }, 0);
      }
      // For leaf accounts, get balance from the map
      return accountBalances.get(account.id) || 0;
    };

    const totals: Record<AccountType, number> = {
      asset: 0,
      liability: 0,
      equity: 0,
      income: 0,
      expense: 0,
    };

    // Only calculate for root accounts (accounts without parent)
    const rootAccounts = accounts.filter(acc => !acc.parentId);
    
    rootAccounts.forEach((account) => {
      const balance = calculateAccountBalance(account);
      totals[account.type] += balance;
    });

    return totals;
  }, [accounts, accountBalances]);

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
    <div className="container mx-auto px-4 py-6 space-y-6">
        <PageHeader
          title={t("accounting.accounts.title")}
          subtitle={t("accounting.accounts.description")}
        />

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {(["asset", "liability", "equity", "revenue", "expense"] as const).map((type) => (
            <Card key={type}>
              <CardContent className="pt-6">
                <div className="text-sm text-muted-foreground mb-1">
                  {t(`accounting.accounts.types.${type}`)}
                </div>
                <div className="text-2xl font-bold">
                  {formatCurrency(totalsByType[type] || 0)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters and Actions */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <AccountFilters
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            accountType={accountTypeFilter}
            onAccountTypeChange={setAccountTypeFilter}
          />
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleExport}>
              <Download className="w-4 h-4 mr-2" />
              {t("accounting.accounts.export")}
            </Button>
            {permissions.canCreate && (
              <Button onClick={handleAddNew}>
                <Plus className="w-4 h-4 mr-2" />
                {t("accounting.accounts.add")}
              </Button>
            )}
          </div>
        </div>

        {/* Accounts Table */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : accounts.length === 0 ? (
          <Card className="border-2 border-dashed border-muted">
            <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
              <div className="p-4 bg-primary/10 rounded-full">
                <Download className="h-12 w-12 text-primary" />
              </div>
              <div className="text-center space-y-2 max-w-md">
                <h3 className="text-xl font-semibold">
                  {t("accounting.accounts.noAccounts")}
                </h3>
                <p className="text-muted-foreground">
                  {t("accounting.accounts.initializeDescription")}
                </p>
              </div>
              <Button 
                onClick={handleInitializeAccounts}
                disabled={initializingAccounts}
                size="lg"
                className="mt-2"
              >
                {initializingAccounts && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t("accounting.accounts.initializeAccounts")}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <AccountsTable
            accounts={filteredAccounts}
            onEdit={handleEdit}
            onRefresh={handleSuccess}
            canEdit={permissions.canEdit}
            canDelete={permissions.canDelete}
          />
        )}

      {/* Account Dialog */}
      <AccountDialog
        open={dialogOpen}
        onOpenChange={handleDialogClose}
        account={selectedAccount}
        onSuccess={handleSuccess}
        organizationId={organizationId || ""}
      />
    </div>
  );
}
