import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Gift, Stamp, CheckCircle2, Calendar, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface LoyaltyCard {
  id: string;
  card_type_id?: string;
  programId?: string;
  status: string;
  services_remaining?: number;
  remainingCredits?: number | null;
  current_stamps?: number;
  currentVisits?: number;
  free_services_available?: number;
  expires_at?: string | null;
  expiresAt?: string | null;
  card_type?: {
    card_type: string;
    name: string;
    name_ar: string;
    services_count: number | null;
    visits_required: number | null;
    free_visits_earned: number | null;
  };
  program?: {
    id: string;
    programType: string;
    name: string;
    nameAr?: string;
    totalCredits: number | null;
    requiredVisits: number | null;
    freeVisits: number | null;
  };
}

interface WorkOrderLoyaltyCardsProps {
  cards: LoyaltyCard[];
  selectedCardId: string | null;
  useFreeService: boolean;
  onSelectCard: (cardId: string | null) => void;
  onToggleFreeService: (useFree: boolean) => void;
  disabled?: boolean;
}

export function WorkOrderLoyaltyCards({
  cards,
  selectedCardId,
  useFreeService,
  onSelectCard,
  onToggleFreeService,
  disabled = false,
}: WorkOrderLoyaltyCardsProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "ar" ? ar : enUS;

  // Helper to get card type info (support both card_type and program)
  const getCardType = (card: LoyaltyCard) => {
    if (card.card_type) {
      return card.card_type;
    }
    if (card.program) {
      return {
        card_type: card.program.programType === 'prepaid_package' ? 'prepaid_package' : 'punch_card',
        name: card.program.name,
        name_ar: card.program.nameAr || card.program.name,
        services_count: card.program.totalCredits,
        visits_required: card.program.requiredVisits,
        free_visits_earned: card.program.freeVisits,
      };
    }
    return null;
  };

  // Helper to get services remaining
  const getServicesRemaining = (card: LoyaltyCard) => {
    return card.services_remaining ?? card.remainingCredits ?? 0;
  };

  // Helper to get current stamps/visits
  const getCurrentStamps = (card: LoyaltyCard) => {
    return card.current_stamps ?? card.currentVisits ?? 0;
  };

  // Helper to get expiry date
  const getExpiresAt = (card: LoyaltyCard) => {
    return card.expires_at ?? card.expiresAt ?? null;
  };

  const activeCards = cards.filter((card) => {
    if (!card || card.status !== "active") return false;
    const cardType = getCardType(card);
    if (!cardType) return false;
    const expiresAt = getExpiresAt(card);
    return !expiresAt || new Date(expiresAt) > new Date();
  });

  const prepaidCards = activeCards.filter((card) => {
    const cardType = getCardType(card);
    if (!cardType || cardType.card_type !== "prepaid_package") return false;
    const servicesRemaining = getServicesRemaining(card);
    const freeServices = card.free_services_available ?? 0;
    return servicesRemaining > 0 || freeServices > 0;
  });

  const stampCards = activeCards.filter((card) => {
    const cardType = getCardType(card);
    if (!cardType || (cardType.card_type !== "punch_card" && cardType.card_type !== "stamp_reward")) return false;
    const currentStamps = getCurrentStamps(card);
    const visitsRequired = cardType.visits_required ?? 0;
    const freeServices = card.free_services_available ?? 0;
    return currentStamps < visitsRequired || freeServices > 0;
  });

  if (cards.length === 0) {
    return null;
  }

  const selectedCard = cards.find((c) => c.id === selectedCardId);
  const canUseFreeService =
    selectedCard && (selectedCard.free_services_available ?? 0) > 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Gift className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">{t("workOrder.loyaltyCards.title")}</h3>
      </div>

      {activeCards.length === 0 ? (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{t("workOrder.loyaltyCards.noActiveCards")}</AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {t("workOrder.loyaltyCards.description")}
          </p>

          <RadioGroup
            value={selectedCardId || "none"}
            onValueChange={(value) => {
              onSelectCard(value === "none" ? null : value);
              onToggleFreeService(false);
            }}
            disabled={disabled}
          >
            {/* No Card Option */}
            <div className="flex items-center space-x-2 space-x-reverse">
              <RadioGroupItem value="none" id="none" />
              <Label htmlFor="none" className="flex-1 cursor-pointer">
                <Card className="p-4 hover:bg-muted/50 transition-colors">
                  <p className="font-medium">{t("workOrder.loyaltyCards.noCard")}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("workOrder.loyaltyCards.payFullPrice")}
                  </p>
                </Card>
              </Label>
            </div>

            {/* Prepaid Package Cards */}
            {prepaidCards.map((card) => {
              const cardType = getCardType(card);
              const servicesRemaining = getServicesRemaining(card);
              const freeServices = card.free_services_available ?? 0;
              const expiresAt = getExpiresAt(card);
              if (!cardType) return null;

              return (
                <div key={card.id} className="flex items-center space-x-2 space-x-reverse">
                  <RadioGroupItem value={card.id} id={card.id} />
                  <Label htmlFor={card.id} className="flex-1 cursor-pointer">
                    <Card
                      className={`p-4 hover:bg-muted/50 transition-colors ${
                        selectedCardId === card.id ? "ring-2 ring-primary bg-primary/5" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <Gift className="h-4 w-4 text-primary" />
                            <p className="font-semibold">
                              {i18n.language === "ar" ? cardType.name_ar : cardType.name}
                            </p>
                            <Badge variant="outline">
                              {t("loyaltyCards.cardTypes.prepaid_package")}
                            </Badge>
                          </div>

                          <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-1">
                              <span className="text-muted-foreground">
                                {t("loyaltyCards.servicesRemaining")}:
                              </span>
                              <span className="font-bold text-primary">
                                {servicesRemaining}/{cardType.services_count ?? 0}
                              </span>
                            </div>

                            {freeServices > 0 && (
                              <Badge variant="default" className="gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                {freeServices} {t("loyaltyCards.freeServices")}
                              </Badge>
                            )}
                          </div>

                          {expiresAt && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {t("loyaltyCards.expiryDate")}:{" "}
                              {format(new Date(expiresAt), "PP", { locale })}
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  </Label>
                </div>
              );
            })}

            {/* Stamp Reward Cards */}
            {stampCards.map((card) => {
              const cardType = getCardType(card);
              const currentStamps = getCurrentStamps(card);
              const freeServices = card.free_services_available ?? 0;
              const expiresAt = getExpiresAt(card);
              if (!cardType) return null;

              return (
                <div key={card.id} className="flex items-center space-x-2 space-x-reverse">
                  <RadioGroupItem value={card.id} id={card.id} />
                  <Label htmlFor={card.id} className="flex-1 cursor-pointer">
                    <Card
                      className={`p-4 hover:bg-muted/50 transition-colors ${
                        selectedCardId === card.id ? "ring-2 ring-primary bg-primary/5" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <Stamp className="h-4 w-4 text-primary" />
                            <p className="font-semibold">
                              {i18n.language === "ar" ? cardType.name_ar : cardType.name}
                            </p>
                            <Badge variant="outline">
                              {t("loyaltyCards.cardTypes.stamp_reward")}
                            </Badge>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="flex gap-1">
                              {Array.from({ length: cardType.visits_required || 0 }).map(
                                (_, i) => (
                                  <Stamp
                                    key={i}
                                    className={`h-5 w-5 ${
                                      i < currentStamps
                                        ? "text-primary fill-primary"
                                        : "text-muted-foreground/30"
                                    }`}
                                  />
                                )
                              )}
                            </div>

                            {freeServices > 0 && (
                              <Badge variant="default" className="gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                {freeServices} {t("loyaltyCards.freeServices")}
                              </Badge>
                            )}
                          </div>

                          {expiresAt && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {t("loyaltyCards.expiryDate")}:{" "}
                              {format(new Date(expiresAt), "PP", { locale })}
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  </Label>
                </div>
              );
            })}
          </RadioGroup>

          {/* Free Service Toggle */}
          {canUseFreeService && selectedCardId && (
            <Alert className="border-green-500/50 bg-green-50 dark:bg-green-950/20">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="font-medium text-green-900 dark:text-green-100">
                    {t("workOrder.loyaltyCards.freeServiceAvailable")}
                  </p>
                  <p className="text-sm text-green-700 dark:text-green-300">
                    {t("workOrder.loyaltyCards.freeServiceDescription")}
                  </p>
                </div>
                <Button
                  variant={useFreeService ? "default" : "outline"}
                  size="sm"
                  onClick={() => onToggleFreeService(!useFreeService)}
                  disabled={disabled}
                  className="ml-4"
                >
                  {useFreeService
                    ? t("workOrder.loyaltyCards.usingFree")
                    : t("workOrder.loyaltyCards.useFree")}
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* Usage Info */}
          {selectedCardId && !useFreeService && selectedCard && (() => {
            const cardType = getCardType(selectedCard);
            if (!cardType) return null;
            return (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {cardType.card_type === "prepaid_package"
                    ? t("workOrder.loyaltyCards.willDeductService")
                    : t("workOrder.loyaltyCards.willAddStamp")}
                </AlertDescription>
              </Alert>
            );
          })()}
        </div>
      )}
    </div>
  );
}
