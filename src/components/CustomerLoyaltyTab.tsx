import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCustomerCards } from "@/hooks/useCustomerCards";
import { useCurrency } from "@/hooks/useCurrency";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Gift, Plus, Calendar, CheckCircle2, Stamp, History } from "lucide-react";
import { format } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import { SellCardDialog } from "./SellCardDialog";

interface CustomerLoyaltyTabProps {
  customerId: string;
}

export function CustomerLoyaltyTab({ customerId }: CustomerLoyaltyTabProps) {
  const { t, i18n } = useTranslation();
  const { formatCurrency } = useCurrency();
  const { cards, transactions, loading, sellCard } = useCustomerCards(customerId || null);
  const [isSellDialogOpen, setIsSellDialogOpen] = useState(false);
  const locale = i18n.language === "ar" ? ar : enUS;

  // Don't render if no customerId
  if (!customerId) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">{t("common.noData") || "No customer selected"}</div>
      </div>
    );
  }

  const getStatusBadge = (status: string, expiresAt: string | null) => {
    const isExpiringSoon = expiresAt && new Date(expiresAt) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    
    if (status === "active") {
      return (
        <Badge variant={isExpiringSoon ? "destructive" : "default"}>
          {isExpiringSoon ? t("loyaltyCards.status.expiring") : t("common.active")}
        </Badge>
      );
    }
    if (status === "expired") return <Badge variant="secondary">{t("loyaltyCards.status.expired")}</Badge>;
    if (status === "used_up") return <Badge variant="outline">{t("loyaltyCards.status.usedUp")}</Badge>;
    return <Badge>{status}</Badge>;
  };

  const getTransactionTypeBadge = (type: string) => {
    const variants: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
      purchase: "default",
      service_use: "secondary",
      stamp_add: "outline",
      reward_claim: "default",
      expiry: "destructive",
      refund: "destructive",
    };
    return <Badge variant={variants[type] || "outline"}>{t(`loyaltyCards.transactionTypes.${type}`)}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header with Sell Button */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">{t("loyaltyCards.customerCards")}</h3>
          <p className="text-sm text-muted-foreground">{t("loyaltyCards.customerCardsSubtitle")}</p>
        </div>
        <Button onClick={() => setIsSellDialogOpen(true)} disabled={loading}>
          <Plus className="h-4 w-4 mr-2" />
          {t("loyaltyCards.sellCard")}
        </Button>
      </div>

      {loading && (
        <div className="flex items-center justify-center p-8">
          <div className="text-muted-foreground">{t("common.loading")}</div>
        </div>
      )}

      <Tabs defaultValue="cards" className="w-full">
        <TabsList>
          <TabsTrigger value="cards">
            <Gift className="h-4 w-4 mr-2" />
            {t("loyaltyCards.activeCards")}
          </TabsTrigger>
          <TabsTrigger value="history">
            <History className="h-4 w-4 mr-2" />
            {t("loyaltyCards.transactionHistory")}
          </TabsTrigger>
        </TabsList>

        {/* Active Cards Tab */}
        <TabsContent value="cards" className="space-y-4">
          {!loading && cards.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-8">
                <Gift className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">{t("loyaltyCards.noCards")}</p>
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => setIsSellDialogOpen(true)}
                >
                  {t("loyaltyCards.sellFirstCard")}
                </Button>
              </CardContent>
            </Card>
          ) : !loading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {cards.map((card) => (
                <Card key={card.id} className="relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 bg-primary/5 rounded-full" />
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">
                          {i18n.language === "ar" ? card.card_type.name_ar : card.card_type.name}
                        </CardTitle>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(card.status, card.expires_at)}
                          <Badge variant="outline">
                            {t(`loyaltyCards.cardTypes.${card.card_type.card_type}`)}
                          </Badge>
                        </div>
                      </div>
                      <Gift className="h-8 w-8 text-primary" />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Prepaid Package Card Info */}
                    {card.card_type.card_type === "prepaid_package" && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">{t("loyaltyCards.servicesRemaining")}</span>
                          <span className="text-2xl font-bold text-primary">
                            {card.services_remaining}/{card.card_type.services_count}
                          </span>
                        </div>
                        {card.free_services_available > 0 && (
                          <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
                            <CheckCircle2 className="h-4 w-4" />
                            {t("loyaltyCards.freeServicesAvailable", { count: card.free_services_available })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Stamp Reward Card Info */}
                    {(card.card_type.card_type === "stamp_reward" || card.card_type.card_type === "punch_card") && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">{t("loyaltyCards.currentStamps")}</span>
                          <span className="text-2xl font-bold text-primary">
                            {card.current_stamps}/{card.card_type.visits_required}
                          </span>
                        </div>
                        {/* Stamp visual indicator */}
                        <div className="flex gap-1 flex-wrap">
                          {Array.from({ length: card.card_type.visits_required || 0 }).map((_, i) => (
                            <Stamp
                              key={i}
                              className={`h-6 w-6 ${
                                i < card.current_stamps
                                  ? "text-primary fill-primary"
                                  : "text-muted-foreground/30"
                              }`}
                            />
                          ))}
                        </div>
                        {card.free_services_available > 0 && (
                          <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
                            <CheckCircle2 className="h-4 w-4" />
                            {t("loyaltyCards.freeServicesAvailable", { count: card.free_services_available })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Card Details */}
                    <div className="pt-4 border-t space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("loyaltyCards.purchasePrice")}</span>
                        <span className="font-medium">{formatCurrency(card.purchase_price)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("loyaltyCards.purchaseDate")}</span>
                        <span>{format(new Date(card.purchase_date), "PP", { locale })}</span>
                      </div>
                      {card.expires_at && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">{t("loyaltyCards.expiryDate")}</span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(card.expires_at), "PP", { locale })}
                          </span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : null}
        </TabsContent>

        {/* Transaction History Tab */}
        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>{t("loyaltyCards.transactionHistory")}</CardTitle>
            </CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {t("loyaltyCards.noTransactions")}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("loyaltyCards.date")}</TableHead>
                      <TableHead>{t("loyaltyCards.type")}</TableHead>
                      <TableHead>{t("loyaltyCards.workOrder")}</TableHead>
                      <TableHead className="text-right">{t("loyaltyCards.change")}</TableHead>
                      <TableHead>{t("loyaltyCards.notes")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((transaction) => (
                      <TableRow key={transaction.id}>
                        <TableCell>
                          {format(new Date(transaction.transaction_date), "PPp", { locale })}
                        </TableCell>
                        <TableCell>{getTransactionTypeBadge(transaction.transaction_type)}</TableCell>
                        <TableCell>
                          {transaction.work_order?.work_order_number || "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          {transaction.services_change !== null && transaction.services_change !== 0 && (
                            <span className={transaction.services_change > 0 ? "text-green-600" : "text-red-600"}>
                              {transaction.services_change > 0 ? "+" : ""}
                              {transaction.services_change} {t("loyaltyCards.services")}
                            </span>
                          )}
                          {transaction.stamps_change !== null && transaction.stamps_change !== 0 && (
                            <span className={transaction.stamps_change > 0 ? "text-green-600" : "text-red-600"}>
                              {transaction.stamps_change > 0 ? "+" : ""}
                              {transaction.stamps_change} {t("loyaltyCards.stamps")}
                            </span>
                          )}
                          {transaction.free_services_change !== null && transaction.free_services_change !== 0 && (
                            <span className={transaction.free_services_change > 0 ? "text-green-600" : "text-red-600"}>
                              {transaction.free_services_change > 0 ? "+" : ""}
                              {transaction.free_services_change} {t("loyaltyCards.freeServices")}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {transaction.notes || "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <SellCardDialog
        open={isSellDialogOpen}
        onOpenChange={setIsSellDialogOpen}
        onSell={sellCard}
      />
    </div>
  );
}
