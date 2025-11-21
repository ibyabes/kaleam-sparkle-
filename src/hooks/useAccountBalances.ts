import { useQuery } from "@tanstack/react-query";
import { useAccounts } from "./useAccounts";
import { Account } from "@/types";

export interface AccountBalance {
  id: string;
  account_name: string;
  account_name_ar: string;
  current_balance: number;
  account_type: string;
}

export const useAccountBalances = () => {
  const { data: accounts, isLoading } = useAccounts();

  const { data: accountBalances } = useQuery({
    queryKey: ["account-balances"],
    queryFn: async () => {
      if (!accounts) return [];

      // Fetch balances for top 6 accounts
      const topAccounts = accounts
        .filter((acc) => acc.isActive)
        .slice(0, 6);

      // For now, return accounts with balance 0 (we'll need to fetch actual balances)
      // In a real implementation, you'd call useAccountBalance for each account
      return topAccounts.map((acc) => ({
        id: acc.id,
        account_name: acc.name,
        account_name_ar: acc.name, // You may want to add Arabic name to Account type
        current_balance: 0, // Will be fetched separately if needed
        account_type: acc.type,
      }));
    },
    enabled: !!accounts || !isLoading,
    initialData: [],
  });

  return {
    accounts: accountBalances || [],
    setAccounts: () => {}, // No-op for compatibility
    loading: isLoading,
  };
};
