import { useState, useEffect } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { loyaltyApi } from "@/api/loyaltyApi";
import { LoyaltyCard } from "@/types";

export interface CustomerLoyaltyCard {
  id: string;
  customer_id: string;
  card_type_id: string;
  status: string;
  services_remaining: number;
  current_stamps: number;
  free_services_available: number;
  purchase_price: number;
  purchase_date: string;
  expires_at: string | null;
  customer: {
    name: string;
    phone: string;
  };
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

interface Filters {
  status: string;
  cardType: string;
  searchQuery: string;
}

export const useCustomerLoyaltyCards = (filters: Filters) => {
  const { user, organizationId } = useAuthStore();
  const [cards, setCards] = useState<CustomerLoyaltyCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    expired: 0,
    usedUp: 0,
  });

  useEffect(() => {
    loadCards();
  }, [user, organizationId, filters]);

  const loadCards = async () => {
    if (!user || !organizationId) return;

    try {
      setLoading(true);

      // Get all cards for the organization
      const allCards = await loyaltyApi.getAllCards({ status: undefined });

      // Transform to match CustomerLoyaltyCard interface
      let transformedCards: CustomerLoyaltyCard[] = allCards.map((card: LoyaltyCard) => ({
        id: card.id,
        customer_id: card.customerId,
        card_type_id: card.programId,
        status: card.status,
        services_remaining: card.remainingCredits ?? 0,
        current_stamps: card.currentVisits,
        free_services_available: 0, // TODO: Calculate from transactions
        purchase_price: 0, // TODO: Get from program packagePrice
        purchase_date: card.startedAt,
        expires_at: card.expiresAt,
        customer: card.customer ? {
          name: card.customer.fullName,
          phone: card.customer.phone,
        } : { name: "", phone: "" },
        card_type: card.program ? {
          card_type: card.program.programType === 'prepaid_package' ? 'prepaid_package' : 'punch_card',
          name: card.program.name,
          name_ar: card.program.nameAr || card.program.name,
          services_count: card.program.totalCredits,
          package_price: card.program.packagePrice ?? null,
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
      }));

      // Apply filters
      if (filters.status && filters.status !== "all") {
        transformedCards = transformedCards.filter(card => card.status === filters.status);
      }

      if (filters.cardType && filters.cardType !== "all") {
        transformedCards = transformedCards.filter(
          card => card.card_type.card_type === filters.cardType
        );
      }

      // Apply search filter
      if (filters.searchQuery) {
        const searchLower = filters.searchQuery.toLowerCase();
        transformedCards = transformedCards.filter(
          (card) =>
            card.customer?.name?.toLowerCase().includes(searchLower) ||
            card.customer?.phone?.includes(searchLower)
        );
      }

      setCards(transformedCards);

      // Calculate stats
      setStats({
        total: allCards.length,
        active: allCards.filter((c: LoyaltyCard) => c.status === "active").length,
        expired: allCards.filter((c: LoyaltyCard) => c.status === "expired").length,
        usedUp: allCards.filter((c: LoyaltyCard) => c.status === "cancelled").length,
      });
    } catch (error) {
      console.error("Error loading cards:", error);
    } finally {
      setLoading(false);
    }
  };

  const cancelCard = async (cardId: string) => {
    try {
      await loyaltyApi.changeCardStatus(cardId, "cancelled" as any);
      await loadCards();
      return { success: true };
    } catch (error) {
      console.error("Error cancelling card:", error);
      return { success: false, error };
    }
  };

  const extendCard = async (cardId: string, additionalDays: number) => {
    try {
      const card = await loyaltyApi.getCardById(cardId);
      if (!card) throw new Error("Card not found");

      const currentExpiry = card.expiresAt ? new Date(card.expiresAt) : new Date();
      const newExpiry = new Date(currentExpiry);
      newExpiry.setDate(newExpiry.getDate() + additionalDays);

      await loyaltyApi.updateCard(cardId, { expiresAt: newExpiry });
      await loadCards();
      return { success: true };
    } catch (error) {
      console.error("Error extending card:", error);
      return { success: false, error };
    }
  };

  return {
    cards,
    loading,
    stats,
    cancelCard,
    extendCard,
    refresh: loadCards,
  };
};
