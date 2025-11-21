import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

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
  const { user } = useAuth();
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
  }, [user, filters]);

  const loadCards = async () => {
    if (!user) return;

    try {
      setLoading(true);

      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user.id)
        .single();

      if (!profile) return;

      let query = supabase
        .from("customer_loyalty_cards")
        .select(`
          *,
          customer:customers(name, phone),
          card_type:loyalty_card_types(*)
        `)
        .eq("organization_id", profile.organization_id);

      // Apply filters
      if (filters.status && filters.status !== "all") {
        query = query.eq("status", filters.status);
      }

      if (filters.cardType && filters.cardType !== "all") {
        query = query.eq("card_type.card_type", filters.cardType);
      }

      const { data, error } = await query.order("purchase_date", { ascending: false });

      if (error) throw error;

      let filteredData = data || [];

      // Apply search filter
      if (filters.searchQuery) {
        const searchLower = filters.searchQuery.toLowerCase();
        filteredData = filteredData.filter(
          (card: any) =>
            card.customer?.name?.toLowerCase().includes(searchLower) ||
            card.customer?.phone?.includes(searchLower)
        );
      }

      setCards(filteredData as CustomerLoyaltyCard[]);

      // Calculate stats
      const allCards = data || [];
      setStats({
        total: allCards.length,
        active: allCards.filter((c: any) => c.status === "active").length,
        expired: allCards.filter((c: any) => c.status === "expired").length,
        usedUp: allCards.filter((c: any) => c.status === "used_up").length,
      });
    } catch (error) {
      console.error("Error loading cards:", error);
    } finally {
      setLoading(false);
    }
  };

  const cancelCard = async (cardId: string) => {
    try {
      const { error } = await supabase
        .from("customer_loyalty_cards")
        .update({ status: "cancelled" })
        .eq("id", cardId);

      if (error) throw error;
      await loadCards();
      return { success: true };
    } catch (error) {
      console.error("Error cancelling card:", error);
      return { success: false, error };
    }
  };

  const extendCard = async (cardId: string, additionalDays: number) => {
    try {
      const { data: card } = await supabase
        .from("customer_loyalty_cards")
        .select("expires_at")
        .eq("id", cardId)
        .single();

      if (!card) throw new Error("Card not found");

      const currentExpiry = card.expires_at ? new Date(card.expires_at) : new Date();
      const newExpiry = new Date(currentExpiry);
      newExpiry.setDate(newExpiry.getDate() + additionalDays);

      const { error } = await supabase
        .from("customer_loyalty_cards")
        .update({ expires_at: newExpiry.toISOString() })
        .eq("id", cardId);

      if (error) throw error;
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
