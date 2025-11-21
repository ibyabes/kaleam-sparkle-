import { useState, useEffect, useMemo } from "react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Edit, Trash2, ChevronRight, ChevronDown, Eye, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { Badge } from "@/components/ui/badge";
import { useDeleteAccount, useAccountBalance } from "@/hooks/useAccounts";
import { Account, AccountType } from "@/types";
import { toast } from "sonner";
import { useCurrency } from "@/hooks/useCurrency";
import { accountsApi } from "@/api/accountsApi";

interface AccountsTableProps {
  accounts: Account[];
  onEdit: (account: Account) => void;
  onRefresh: () => void;
  canEdit: boolean;
  canDelete: boolean;
}

export function AccountsTable({
  accounts,
  onEdit,
  onRefresh,
  canEdit,
  canDelete,
}: AccountsTableProps) {
  const { t, i18n } = useTranslation();
  const { formatCurrency } = useCurrency();
  const navigate = useNavigate();
  const deleteMutation = useDeleteAccount();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState<Account | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [accountBalances, setAccountBalances] = useState<Map<string, number>>(new Map());
  const [accountsWithTransactions, setAccountsWithTransactions] = useState<Set<string>>(new Set());

  // Load balances for all accounts (only leaf accounts, not parents)
  // Also check if account has any transactions
  useEffect(() => {
    const loadBalances = async () => {
      const balances = new Map<string, number>();
      const hasTransactions = new Set<string>();
      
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
          
          // Check if account has any transactions
          // If debitTotal or creditTotal > 0, account has transactions
          if (result.debitTotal > 0 || result.creditTotal > 0) {
            hasTransactions.add(account.id);
          }
        } catch (error) {
          console.error(`Error loading balance for account ${account.id}:`, error);
          balances.set(account.id, 0);
        }
      });

      await Promise.all(balancePromises);
      setAccountBalances(balances);
      setAccountsWithTransactions(hasTransactions);
    };

    if (accounts.length > 0) {
      loadBalances();
    }
  }, [accounts]);

  const calculateTotalBalance = (account: Account): number => {
    if (account.children && account.children.length > 0) {
      // Sum of all children balances
      return account.children.reduce((sum, child) => {
        return sum + calculateTotalBalance(child);
      }, 0);
    }
    // For leaf accounts, get balance from the map
    return accountBalances.get(account.id) || 0;
  };

  const handleDeleteClick = (account: Account) => {
    setAccountToDelete(account);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!accountToDelete) return;

    try {
      await deleteMutation.mutateAsync(accountToDelete.id);
      toast.success(t("accounting.accounts.success.deleted"));
      onRefresh();
      setDeleteDialogOpen(false);
    } catch (error: any) {
      console.error("Error deleting account:", error);
      const errorMessage = error?.response?.data?.message || error?.message;
      if (errorMessage?.includes("foreign key") || errorMessage?.includes("constraint")) {
        toast.error(t("accounting.accounts.deleteWarning"));
      } else {
        toast.error(errorMessage || t("accounting.accounts.error.delete"));
      }
    }
  };

  const toggleRow = (accountId: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(accountId)) {
      newExpanded.delete(accountId);
      console.log(`Collapsing account ${accountId}`);
    } else {
      newExpanded.add(accountId);
      console.log(`Expanding account ${accountId}`);
    }
    setExpandedRows(newExpanded);
  };

  const buildHierarchy = (accounts: Account[]): Account[] => {
    // Check if backend already returned hierarchy with children
    const hasChildrenFromBackend = accounts.some(acc => acc.children && acc.children.length > 0);
    
    if (hasChildrenFromBackend) {
      // Backend already returned hierarchy, just filter root accounts and sort
      const roots = accounts.filter(acc => !acc.parentId);
      
      // Sort function
      const sortChildren = (account: Account): Account => {
        if (account.children && account.children.length > 0) {
          account.children = account.children
            .map(sortChildren)
            .sort((a, b) => a.code.localeCompare(b.code));
        }
        return account;
      };

      const sortedRoots = roots.map(sortChildren).sort((a, b) => a.code.localeCompare(b.code));
      
      // Debug: log hierarchy structure
      if (process.env.NODE_ENV === 'development') {
        console.log('Using backend hierarchy:', sortedRoots.map(r => ({ code: r.code, childrenCount: r.children?.length || 0 })));
      }
      
      return sortedRoots;
    }

    // Build hierarchy from flat list
    const accountMap = new Map<string, Account>();
    const roots: Account[] = [];

    // First pass: create map of all accounts
    accounts.forEach((acc) => {
      accountMap.set(acc.id, { 
        ...acc, 
        children: []
      });
    });

    // Second pass: build hierarchy based on parentId
    accounts.forEach((acc) => {
      const account = accountMap.get(acc.id)!;
      if (acc.parentId) {
        const parent = accountMap.get(acc.parentId);
        if (parent) {
          parent.children = parent.children || [];
          parent.children.push(account);
        } else {
          // Parent not found, treat as root
          roots.push(account);
        }
      } else {
        // No parent, it's a root account
        roots.push(account);
      }
    });

    // Sort children by code for consistent display
    const sortChildren = (account: Account): Account => {
      if (account.children && account.children.length > 0) {
        account.children = account.children
          .map(sortChildren)
          .sort((a, b) => a.code.localeCompare(b.code));
      }
      return account;
    };

    const sortedRoots = roots.map(sortChildren).sort((a, b) => a.code.localeCompare(b.code));
    
    // Debug: log hierarchy structure
    if (process.env.NODE_ENV === 'development') {
      console.log('Built hierarchy from flat list:', sortedRoots.map(r => ({ code: r.code, childrenCount: r.children?.length || 0 })));
    }
    
    return sortedRoots;
  };

  // Check if account or any of its children have transactions
  const hasTransactions = (account: Account): boolean => {
    // Check if this account has transactions
    if (accountsWithTransactions.has(account.id)) {
      return true;
    }
    
    // Check if any child has transactions
    if (account.children && account.children.length > 0) {
      return account.children.some(child => hasTransactions(child));
    }
    
    return false;
  };

  const renderAccountRow = (account: Account, level: number = 0) => {
    const hasChildren = account.children && account.children.length > 0;
    const isExpanded = expandedRows.has(account.id);
    const isRTL = i18n.language === 'ar';
    const accountName = isRTL && account.nameAr ? account.nameAr : account.name;
    const accountHasTransactions = hasTransactions(account);
    
    // Debug logging
    if (process.env.NODE_ENV === 'development' && hasChildren) {
      console.log(`Account ${account.code} has ${account.children?.length} children, expanded: ${isExpanded}`);
    }

    return (
      <>
        <TableRow key={account.id} className="group">
          <TableCell>
            <div className="flex items-center gap-2" style={{ paddingLeft: `${level * 24}px` }}>
              {hasChildren ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => toggleRow(account.id)}
                >
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </Button>
              ) : (
                <div className="w-6" />
              )}
              <span className="font-mono text-sm">{account.code}</span>
            </div>
          </TableCell>
          <TableCell>
            <div className="font-medium">{accountName}</div>
          </TableCell>
          <TableCell>
            <Badge variant="outline">
              {t(`accounting.accounts.types.${account.type}`)}
            </Badge>
          </TableCell>
          <TableCell className="text-right font-mono">
            {hasChildren ? (
              <span className="font-bold text-primary">
                {formatCurrency(calculateTotalBalance(account))}
              </span>
            ) : (
              <span>
                {formatCurrency(accountBalances.get(account.id) || 0)}
              </span>
            )}
          </TableCell>
          <TableCell>
            <Badge
              variant={account.isActive ? "default" : "secondary"}
              className="font-bold"
            >
              {account.isActive
                ? t("accounting.accounts.statusOptions.active")
                : t("accounting.accounts.statusOptions.inactive")}
            </Badge>
          </TableCell>
          <TableCell>
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(`/accounts/${account.id}/ledger`)}
                className="h-8 w-8"
                title={t("accounting.accounts.viewLedger")}
              >
                <Eye className="h-4 w-4" />
              </Button>
              {canEdit && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onEdit(account)}
                  className="h-8 w-8"
                >
                  <Edit className="h-4 w-4" />
                </Button>
              )}
              {canDelete && !accountHasTransactions && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDeleteClick(account)}
                  className="h-8 w-8 text-destructive hover:text-destructive"
                  disabled={deleteMutation.isPending}
                  title={t("accounting.accounts.delete")}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
              {canDelete && accountHasTransactions && (
                <Button
                  variant="ghost"
                  size="icon"
                  disabled
                  className="h-8 w-8 text-muted-foreground cursor-not-allowed opacity-50"
                  title={t("accounting.accounts.deleteWarning") || "Cannot delete account with transactions"}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </TableCell>
        </TableRow>
        {hasChildren && isExpanded && (
          <>
            {account.children!.map((child) => (
              <React.Fragment key={child.id}>
                {renderAccountRow(child, level + 1)}
              </React.Fragment>
            ))}
          </>
        )}
      </>
    );
  };

  const hierarchicalAccounts = useMemo(() => {
    const hierarchy = buildHierarchy(accounts);
    // Debug: log the hierarchy structure
    if (process.env.NODE_ENV === 'development') {
      console.log('Accounts hierarchy:', hierarchy);
      console.log('Total accounts:', accounts.length);
      console.log('Root accounts:', hierarchy.length);
    }
    return hierarchy;
  }, [accounts]);

  if (accounts.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground mb-2">{t("accounting.accounts.noAccounts")}</p>
        <p className="text-sm text-muted-foreground">{t("accounting.accounts.createFirst")}</p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[200px]">{t("accounting.accounts.accountCode")}</TableHead>
              <TableHead>{t("accounting.accounts.accountName")}</TableHead>
              <TableHead>{t("accounting.accounts.accountType")}</TableHead>
              <TableHead className="text-right">{t("accounting.accounts.currentBalance")}</TableHead>
              <TableHead>{t("accounting.accounts.status")}</TableHead>
              <TableHead className="w-[100px]">{t("accounting.accounts.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {hierarchicalAccounts.map((account) => (
              <React.Fragment key={account.id}>
                {renderAccountRow(account)}
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("accounting.accounts.delete")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("accounting.accounts.deleteConfirm")}
              {accountToDelete && (
                <div className="mt-2 p-2 bg-muted rounded-md">
                  <span className="font-mono">{accountToDelete.code}</span> -{" "}
                  <span>{accountToDelete.name}</span>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              {t("common.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("common.loading")}
                </>
              ) : (
                t("common.delete")
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
