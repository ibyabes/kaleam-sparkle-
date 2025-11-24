import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useCurrency } from "@/hooks/useCurrency";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToast } from "@/hooks/use-toast";
import { loyaltyApi } from "@/api/loyaltyApi";
import { LoyaltyProgram } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Calendar, DollarSign, Gift } from "lucide-react";

interface CardType {
  id: string;
  card_type: string;
  name: string;
  name_ar: string;
  package_price: number | null;
  services_count: number | null;
  visits_required: number | null;
  free_visits_earned: number | null;
  valid_for_days: number | null;
  validTo?: string | null;
}

interface SellCardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSell: (cardTypeId: string, purchasePrice: number) => Promise<{ success: boolean; error?: any }>;
}

export function SellCardDialog({ open, onOpenChange, onSell }: SellCardDialogProps) {
  const { t, i18n } = useTranslation();
  const { organizationId } = useAuthStore();
  const { toast } = useToast();
  const { formatCurrency } = useCurrency();
  const [cardTypes, setCardTypes] = useState<CardType[]>([]);
  const [selectedCardTypeId, setSelectedCardTypeId] = useState<string>("");
  const [purchasePrice, setPurchasePrice] = useState<string>("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && organizationId) {
      loadCardTypes();
      setSelectedCardTypeId("");
      setPurchasePrice("");
    }
  }, [open, organizationId]);

  useEffect(() => {
    // Auto-fill price when card type is selected
    if (selectedCardTypeId) {
      const cardType = cardTypes.find((c) => c.id === selectedCardTypeId);
      if (cardType?.package_price) {
        setPurchasePrice(cardType.package_price.toString());
      }
    }
  }, [selectedCardTypeId, cardTypes]);

  const loadCardTypes = async () => {
    if (!organizationId) return;

    try {
      // Get all active programs for the organization
      const programs = await loyaltyApi.getAllPrograms();
      
      // Transform to CardType format
      const transformed: CardType[] = programs
        .filter((p: LoyaltyProgram) => p.isActive)
        .map((p: LoyaltyProgram) => {
          // Calculate valid_for_days from validTo if available
          let validForDays: number | null = null;
          if (p.validTo) {
            const now = new Date();
            const validTo = new Date(p.validTo);
            const diffTime = validTo.getTime() - now.getTime();
            validForDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          }

          return {
            id: p.id,
            card_type: p.programType === 'prepaid_package' ? 'prepaid_package' : 'punch_card',
            name: p.name,
            name_ar: p.nameAr || p.name,
            package_price: p.packagePrice,
            services_count: p.totalCredits,
            visits_required: p.requiredVisits,
            free_visits_earned: p.freeVisits,
            valid_for_days: validForDays,
            validTo: p.validTo ? new Date(p.validTo).toISOString() : null,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name));

      setCardTypes(transformed);
    } catch (error) {
      console.error("Error loading card types:", error);
      toast({
        variant: "destructive",
        title: t("common.error"),
        description: t("loyaltyCards.errorLoadingCardTypes"),
      });
    }
  };

  const handleSell = async () => {
    if (!selectedCardTypeId || !purchasePrice) {
      toast({
        variant: "destructive",
        title: t("common.error"),
        description: t("loyaltyCards.fillAllFields"),
      });
      return;
    }

    setLoading(true);
    try {
      const result = await onSell(selectedCardTypeId, parseFloat(purchasePrice));
      
      if (result.success) {
        toast({
          title: t("common.success"),
          description: t("loyaltyCards.cardSoldSuccessfully"),
        });
        onOpenChange(false);
      } else {
        throw result.error;
      }
    } catch (error) {
      console.error("Error selling card:", error);
      toast({
        variant: "destructive",
        title: t("common.error"),
        description: t("loyaltyCards.errorSellingCard"),
      });
    } finally {
      setLoading(false);
    }
  };

  const selectedCardType = cardTypes.find((c) => c.id === selectedCardTypeId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{t("loyaltyCards.sellCard")}</DialogTitle>
          <DialogDescription>{t("loyaltyCards.sellCardDescription")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Card Type Selection */}
          <div className="space-y-2">
            <Label>{t("loyaltyCards.cardType")}</Label>
            <Select value={selectedCardTypeId} onValueChange={setSelectedCardTypeId}>
              <SelectTrigger>
                <SelectValue placeholder={t("loyaltyCards.selectCardType")} />
              </SelectTrigger>
              <SelectContent>
                {cardTypes.map((cardType) => (
                  <SelectItem key={cardType.id} value={cardType.id}>
                    <div className="flex items-center gap-2">
                      <span>{i18n.language === "ar" ? cardType.name_ar : cardType.name}</span>
                      <Badge variant="outline" className="text-xs">
                        {t(`loyaltyCards.cardTypes.${cardType.card_type}`)}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Selected Card Details */}
          {selectedCardType && (
            <div className="p-4 border rounded-lg space-y-3 bg-muted/30">
              <div className="flex items-start gap-3">
                <Gift className="h-5 w-5 text-primary mt-0.5" />
                <div className="flex-1 space-y-2">
                  <h4 className="font-medium">
                    {i18n.language === "ar" ? selectedCardType.name_ar : selectedCardType.name}
                  </h4>
                  
                  {selectedCardType.card_type === "prepaid_package" && (
                    <div className="text-sm text-muted-foreground space-y-1">
                      <div className="flex items-center gap-2">
                        <span>{t("loyaltyCards.servicesIncluded")}:</span>
                        <span className="font-medium text-foreground">
                          {selectedCardType.services_count} {t("loyaltyCards.services")}
                        </span>
                      </div>
                    </div>
                  )}

                  {(selectedCardType.card_type === "punch_card" || selectedCardType.card_type === "stamp_reward") && (
                    <div className="text-sm text-muted-foreground space-y-1">
                      <div className="flex items-center gap-2">
                        <span>{t("loyaltyCards.rewardProgram")}:</span>
                        <span className="font-medium text-foreground">
                          {selectedCardType.visits_required} {t("loyaltyCards.visits")} = {selectedCardType.free_visits_earned} {t("loyaltyCards.freeService")}
                        </span>
                      </div>
                    </div>
                  )}

                  {selectedCardType.valid_for_days && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>{t("loyaltyCards.validFor", { days: selectedCardType.valid_for_days })}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Purchase Price */}
          <div className="space-y-2">
            <Label>{t("loyaltyCards.purchasePrice")}</Label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="number"
                step="0.01"
                min="0"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                className="pl-9"
                placeholder="0.00"
              />
            </div>
            {selectedCardType?.package_price && (
              <p className="text-xs text-muted-foreground">
                {t("loyaltyCards.suggestedPrice")}: {formatCurrency(selectedCardType.package_price)}
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            {t("common.cancel")}
          </Button>
          <Button onClick={handleSell} disabled={loading || !selectedCardTypeId || !purchasePrice}>
            {loading ? t("common.saving") : t("loyaltyCards.sellCard")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
