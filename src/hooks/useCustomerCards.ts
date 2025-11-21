import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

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
  const { user } = useAuth();
  const [cards, setCards] = useState<CustomerCard[]>([]);
  const [transactions, setTransactions] = useState<CardTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [organizationId, setOrganizationId] = useState<string | null>(null);

  useEffect(() => {
    loadOrganizationId();
  }, [user]);

  useEffect(() => {
    if (customerId && organizationId) {
      loadCards();
      loadTransactions();
    }
  }, [customerId, organizationId]);

  const loadOrganizationId = async () => {
    if (!user) return;
    
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user.id)
        .single();
      
      if (profile) {
        setOrganizationId(profile.organization_id);
      }
    } catch (error) {
      console.error("Error loading organization:", error);
    }
  };

  const loadCards = async () => {
    if (!customerId || !organizationId) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("customer_loyalty_cards")
        .select(`
          *,
          card_type:loyalty_card_types(*)
        `)
        .eq("customer_id", customerId)
        .eq("organization_id", organizationId)
        .neq("status", "cancelled")
        .order("purchase_date", { ascending: false });

      if (error) throw error;
      setCards((data as any) || []);
    } catch (error) {
      console.error("Error loading cards:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadTransactions = async () => {
    if (!customerId || !organizationId) return;

    try {
      // Get all card IDs for this customer
      const { data: customerCards } = await supabase
        .from("customer_loyalty_cards")
        .select("id")
        .eq("customer_id", customerId)
        .eq("organization_id", organizationId);

      if (!customerCards || customerCards.length === 0) return;

      const cardIds = customerCards.map(c => c.id);

      const { data, error } = await supabase
        .from("loyalty_card_transactions")
        .select(`
          *,
          work_order:work_orders(work_order_number)
        `)
        .in("loyalty_card_id", cardIds)
        .eq("organization_id", organizationId)
        .order("transaction_date", { ascending: false })
        .limit(50);

      if (error) throw error;
      setTransactions((data as any) || []);
    } catch (error) {
      console.error("Error loading transactions:", error);
    }
  };

  const sellCard = async (cardTypeId: string, purchasePrice: number) => {
    if (!customerId || !organizationId) return { success: false };

    try {
      // Get card type details
      const { data: cardType } = await supabase
        .from("loyalty_card_types")
        .select("*")
        .eq("id", cardTypeId)
        .single();

      if (!cardType) throw new Error("Card type not found");

      // Calculate expiry date
      let expiresAt = null;
      if (cardType.valid_for_days) {
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + cardType.valid_for_days);
        expiresAt = expiryDate.toISOString();
      }

      // Create loyalty card
      const { data: newCard, error } = await supabase
        .from("customer_loyalty_cards")
        .insert({
          customer_id: customerId,
          organization_id: organizationId,
          card_type_id: cardTypeId,
          purchase_price: purchasePrice,
          services_remaining: cardType.services_count || 0,
          current_stamps: 0,
          free_services_available: 0,
          expires_at: expiresAt,
          status: "active",
        })
        .select()
        .single();

      if (error) throw error;

      // Create transaction record
      await supabase
        .from("loyalty_card_transactions")
        .insert({
          loyalty_card_id: newCard.id,
          organization_id: organizationId,
          transaction_type: "purchase",
          services_change: cardType.services_count || 0,
          created_by: user?.id,
        });

      await loadCards();
      await loadTransactions();
      return { success: true };
    } catch (error) {
      console.error("Error selling card:", error);
      return { success: false, error };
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
