import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCustomerLoyaltyCards } from "@/hooks/useCustomerLoyaltyCards";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { toast } from "sonner";
import { Search, CreditCard, Stamp, XCircle, Clock, Calendar } from "lucide-react";
import { format } from "date-fns";

const CustomerLoyaltyCards = () => {
  const { t, i18n } = useTranslation();
  const [filters, setFilters] = useState({
    status: "all",
    cardType: "all",
    searchQuery: "",
  });

  const { cards, loading, stats, cancelCard, extendCard, refresh } =
    useCustomerLoyaltyCards(filters);

  const [extendDialogOpen, setExtendDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [extensionDays, setExtensionDays] = useState("30");

  const handleCancelCard = async () => {
    if (!selectedCard) return;

    const result = await cancelCard(selectedCard);
    if (result.success) {
      toast.success(t("customerLoyaltyCards.cardCancelled"));
      setCancelDialogOpen(false);
      setSelectedCard(null);
    } else {
      toast.error(t("common.error"));
    }
  };

  const handleExtendCard = async () => {
    if (!selectedCard) return;

    const days = parseInt(extensionDays);
    if (isNaN(days) || days <= 0) {
      toast.error(t("customerLoyaltyCards.invalidDays"));
      return;
    }

    const result = await extendCard(selectedCard, days);
    if (result.success) {
      toast.success(t("customerLoyaltyCards.cardExtended"));
      setExtendDialogOpen(false);
      setSelectedCard(null);
      setExtensionDays("30");
    } else {
      toast.error(t("common.error"));
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { variant: any; label: string }> = {
      active: { variant: "default", label: t("customerLoyaltyCards.status.active") },
      expired: { variant: "destructive", label: t("customerLoyaltyCards.status.expired") },
      used_up: { variant: "secondary", label: t("customerLoyaltyCards.status.usedUp") },
      cancelled: { variant: "outline", label: t("customerLoyaltyCards.status.cancelled") },
    };

    const config = statusConfig[status] || statusConfig.active;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const isExpiringSoon = (expiresAt: string | null) => {
    if (!expiresAt) return false;
    const daysUntilExpiry = Math.floor(
      (new Date(expiresAt).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysUntilExpiry <= 7 && daysUntilExpiry > 0;
  };

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">{t("customerLoyaltyCards.title")}</h1>
          <p className="text-muted-foreground">{t("customerLoyaltyCards.subtitle")}</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("customerLoyaltyCards.stats.total")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("customerLoyaltyCards.stats.active")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("customerLoyaltyCards.stats.expired")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.expired}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("customerLoyaltyCards.stats.usedUp")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-600">{stats.usedUp}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{t("customerLoyaltyCards.filters.title")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>{t("customerLoyaltyCards.filters.search")}</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    placeholder={t("customerLoyaltyCards.filters.searchPlaceholder")}
                    value={filters.searchQuery}
                    onChange={(e) => setFilters({ ...filters, searchQuery: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>{t("customerLoyaltyCards.filters.status")}</Label>
                <Select value={filters.status} onValueChange={(value) => setFilters({ ...filters, status: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("common.all")}</SelectItem>
                    <SelectItem value="active">{t("customerLoyaltyCards.status.active")}</SelectItem>
                    <SelectItem value="expired">{t("customerLoyaltyCards.status.expired")}</SelectItem>
                    <SelectItem value="used_up">{t("customerLoyaltyCards.status.usedUp")}</SelectItem>
                    <SelectItem value="cancelled">{t("customerLoyaltyCards.status.cancelled")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t("customerLoyaltyCards.filters.cardType")}</Label>
                <Select value={filters.cardType} onValueChange={(value) => setFilters({ ...filters, cardType: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("common.all")}</SelectItem>
                    <SelectItem value="prepaid_package">{t("loyaltyCards.types.prepaid")}</SelectItem>
                    <SelectItem value="stamp_reward">{t("loyaltyCards.types.stamp")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cards Table */}
        <Card>
          <CardHeader>
            <CardTitle>{t("customerLoyaltyCards.cardsList")}</CardTitle>
            <CardDescription>
              {t("customerLoyaltyCards.cardsListDescription", { count: cards.length })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">{t("common.loading")}</div>
            ) : cards.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {t("customerLoyaltyCards.noCards")}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("customerLoyaltyCards.table.customer")}</TableHead>
                      <TableHead>{t("customerLoyaltyCards.table.cardType")}</TableHead>
                      <TableHead>{t("customerLoyaltyCards.table.status")}</TableHead>
                      <TableHead>{t("customerLoyaltyCards.table.remaining")}</TableHead>
                      <TableHead>{t("customerLoyaltyCards.table.purchaseDate")}</TableHead>
                      <TableHead>{t("customerLoyaltyCards.table.expiryDate")}</TableHead>
                      <TableHead className="text-right">{t("common.actions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cards.map((card) => (
                      <TableRow key={card.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{card.customer.name}</div>
                            <div className="text-sm text-muted-foreground">{card.customer.phone}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {card.card_type.card_type === "prepaid_package" ? (
                              <CreditCard className="h-4 w-4" />
                            ) : (
                              <Stamp className="h-4 w-4" />
                            )}
                            <span>
                              {i18n.language === "ar" ? card.card_type.name_ar : card.card_type.name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(card.status)}</TableCell>
                        <TableCell>
                          {card.card_type.card_type === "prepaid_package" ? (
                            <span>
                              {card.services_remaining} / {card.card_type.services_count}
                            </span>
                          ) : (
                            <div className="space-y-1">
                              <div className="text-sm">
                                {t("customerLoyaltyCards.table.stamps")}: {card.current_stamps} /{" "}
                                {card.card_type.visits_required}
                              </div>
                              {card.free_services_available > 0 && (
                                <Badge variant="secondary" className="text-xs">
                                  {card.free_services_available} {t("customerLoyaltyCards.table.freeServices")}
                                </Badge>
                              )}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>{format(new Date(card.purchase_date), "dd/MM/yyyy")}</TableCell>
                        <TableCell>
                          {card.expires_at ? (
                            <div className="flex items-center gap-1">
                              {isExpiringSoon(card.expires_at) && (
                                <Clock className="h-4 w-4 text-orange-500" />
                              )}
                              <span className={isExpiringSoon(card.expires_at) ? "text-orange-500" : ""}>
                                {format(new Date(card.expires_at), "dd/MM/yyyy")}
                              </span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">{t("customerLoyaltyCards.noExpiry")}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {card.status === "active" && (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedCard(card.id);
                                    setExtendDialogOpen(true);
                                  }}
                                >
                                  <Calendar className="h-4 w-4 mr-1" />
                                  {t("customerLoyaltyCards.extend")}
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedCard(card.id);
                                    setCancelDialogOpen(true);
                                  }}
                                >
                                  <XCircle className="h-4 w-4 mr-1" />
                                  {t("customerLoyaltyCards.cancel")}
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Extend Dialog */}
        <Dialog open={extendDialogOpen} onOpenChange={setExtendDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("customerLoyaltyCards.extendCard")}</DialogTitle>
              <DialogDescription>{t("customerLoyaltyCards.extendDescription")}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>{t("customerLoyaltyCards.extensionDays")}</Label>
                <Input
                  type="number"
                  value={extensionDays}
                  onChange={(e) => setExtensionDays(e.target.value)}
                  min="1"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setExtendDialogOpen(false);
                  setSelectedCard(null);
                  setExtensionDays("30");
                }}
              >
                {t("common.cancel")}
              </Button>
              <Button onClick={handleExtendCard}>{t("customerLoyaltyCards.extend")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Cancel Dialog */}
        <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("customerLoyaltyCards.cancelConfirm")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("customerLoyaltyCards.cancelWarning")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setSelectedCard(null)}>
                {t("common.cancel")}
              </AlertDialogCancel>
              <AlertDialogAction onClick={handleCancelCard}>
                {t("customerLoyaltyCards.cancel")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </div>
  );
};

export default CustomerLoyaltyCards;
