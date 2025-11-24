import { useState, useEffect } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { loyaltyApi } from "@/api/loyaltyApi";
import { LoyaltyCard } from "@/types";

export interface CustomerCard {
  id: string;
  card_type_id: string;
  status: string;
  services_remaining: number;
  current_stamps: number;
  free_services_available: number;
  purchase_price: number;
  purchase_date: string;
  expires_at: string | null;
  card_type: {
    card_type: string;
    name: string;
    name_ar: string;
    services_count: number | null;
    package_price: number | null;
    visits_required: number | null;
    free_visits_earned: number | null;
  };
}

export interface CardTransaction {
  id: string;
  transaction_type: string;
  transaction_date: string;
  services_change: number | null;
  stamps_change: number | null;
  free_services_change: number | null;
  notes: string | null;
  work_order: {
    work_order_number: string;
  } | null;
}

export const useCustomerCards = (customerId: string | null) => {
  const { organizationId } = useAuthStore();
  const [cards, setCards] = useState<CustomerCard[]>([]);
  const [transactions, setTransactions] = useState<CardTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCards = async () => {
    if (!customerId || !organizationId) {
      setLoading(false);
      setCards([]);
      return;
    }

    try {
      setLoading(true);
      const allCards = await loyaltyApi.getCustomerCards(customerId);
      
      // Get transactions to calculate free_services_available
      let transactions: any[] = [];
      try {
        transactions = await loyaltyApi.getCustomerTransactions(customerId);
      } catch (error) {
        console.error("Error loading transactions for free services calculation:", error);
      }

      // Filter out cancelled cards and transform to CustomerCard format
      const transformedCards: CustomerCard[] = allCards
        .filter((card: LoyaltyCard) => card.status !== "cancelled")
        .map((card: LoyaltyCard) => {
          // Calculate free_services_available from transactions
          let freeServicesAvailable = 0;
          if (card.program?.programType === 'punch_card') {
            // For punch cards, count how many times free services were earned
            const cardTransactions = transactions.filter((tx: any) => 
              tx.loyaltyCardId === card.id && tx.isFreeWash && tx.type === 'redeem'
            );
            freeServicesAvailable = cardTransactions.length;
          } else if (card.program?.programType === 'prepaid_package') {
            // For prepaid packages, free services are when isFreeWash is true
            const freeServiceTransactions = transactions.filter((tx: any) => 
              tx.loyaltyCardId === card.id && tx.isFreeWash && tx.type === 'redeem'
            );
            freeServicesAvailable = freeServiceTransactions.length;
          }

          return {
            id: card.id,
            card_type_id: card.programId,
            status: card.status,
            services_remaining: card.remainingCredits ?? 0,
            current_stamps: card.currentVisits,
            free_services_available: freeServicesAvailable,
            purchase_price: (card.program as any)?.packagePrice ?? 0,
            purchase_date: card.startedAt,
            expires_at: card.expiresAt,
            card_type: card.program ? {
              card_type: card.program.programType === 'prepaid_package' ? 'prepaid_package' : 'punch_card',
              name: card.program.name,
              name_ar: (card.program as any)?.nameAr || card.program.name,
              services_count: card.program.totalCredits,
              package_price: (card.program as any)?.packagePrice ?? null,
              visits_required: card.program.requiredVisits,
              free_visits_earned: card.program.freeVisits,
            } : {
              card_type: 'prepaid_package',
              name: '',
              name_ar: '',
              services_count: null,
              package_price: null,
              visits_required: null,
              free_visits_earned: null,
            },
          };
        });

      setCards(transformedCards);
    } catch (error: any) {
      console.error("Error loading cards:", error);
      // Set empty array on error to prevent UI issues
      setCards([]);
    } finally {
      setLoading(false);
    }
  };

  const loadTransactions = async () => {
    if (!customerId || !organizationId) {
      setTransactions([]);
      return;
    }

    try {
      // Use the new endpoint to get all customer transactions
      const transactions = await loyaltyApi.getCustomerTransactions(customerId);
      
      const transformed: CardTransaction[] = transactions.map((tx: any) => ({
        id: tx.id,
        transaction_type: tx.type,
        transaction_date: tx.createdAt,
        services_change: tx.type === 'earn' ? tx.units : (tx.type === 'redeem' ? -tx.units : null),
        stamps_change: tx.type === 'earn' && tx.program?.programType === 'punch_card' ? tx.units : null,
        free_services_change: tx.isFreeWash ? -1 : null,
        notes: tx.description,
        work_order: tx.workOrder ? { work_order_number: tx.workOrder.workOrderNumber } : null,
      }));

      setTransactions(transformed);
    } catch (error: any) {
      console.error("Error loading transactions:", error);
      // Check if it's a network error (server not running)
      if (error?.code === 'ECONNREFUSED' || error?.message?.includes('Network Error') || error?.response?.status === 0) {
        console.warn("Server is not running. Please start the backend server.");
      }
      // Set empty array on error to prevent UI issues
      setTransactions([]);
    }
  };

  useEffect(() => {
    if (customerId && organizationId) {
      loadCards();
      loadTransactions();
    } else {
      setLoading(false);
      setCards([]);
      setTransactions([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId, organizationId]);


  const sellCard = async (programId: string, purchasePrice: number) => {
    if (!customerId || !organizationId) return { success: false };

    try {
      // Use the new sellCard endpoint which creates card + invoice + transaction
      const result = await loyaltyApi.sellCard({
        programId: programId,
        customerId: customerId,
        purchasePrice: purchasePrice,
        notes: `Purchased for ${purchasePrice}`,
      });

      await loadCards();
      await loadTransactions();
      return { success: true };
    } catch (error: any) {
      console.error("Error selling card:", error);
      // Provide more detailed error message
      const errorMessage = error?.response?.data?.message || error?.message || "Network error. Please check your connection.";
      return { success: false, error: { message: errorMessage } };
    }
  };

  return {
    cards,
    transactions,
    loading,
    sellCard,
    refresh: () => {
      loadCards();
      loadTransactions();
    },
  };
};
