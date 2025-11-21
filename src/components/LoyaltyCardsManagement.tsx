import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import apiClient from "@/api/apiClient";
import { useCurrency } from "@/hooks/useCurrency";
import { useAuthStore } from "@/stores/useAuthStore";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, Edit, Trash2, CreditCard, Stamp } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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

interface LoyaltyCardType {
  id: string;
  card_type: "prepaid_package" | "stamp_reward";
  name: string;
  name_ar: string;
  description?: string;
  description_ar?: string;
  services_count?: number;
  package_price?: number;
  visits_required?: number;
  free_visits_earned?: number;
  valid_for_days?: number;
  is_active: boolean;
}

const LoyaltyCardsManagement = () => {
  const { t, i18n } = useTranslation();
  const { formatCurrency } = useCurrency();
  const { organizationId } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [cardTypes, setCardTypes] = useState<LoyaltyCardType[]>([]);
  const [moduleEnabled, setModuleEnabled] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<LoyaltyCardType | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [cardToDelete, setCardToDelete] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const [formData, setFormData] = useState({
    card_type: "prepaid_package" as "prepaid_package" | "stamp_reward",
    name: "",
    name_ar: "",
    description: "",
    description_ar: "",
    services_count: "",
    package_price: "",
    visits_required: "",
    free_visits_earned: "1",
    valid_for_days: "",
  });

  useEffect(() => {
    loadData();
  }, [organizationId]);

  const loadData = async () => {
    if (!organizationId) return;

    try {
      setLoading(true);

      // Load module settings
      const { data: settings } = await apiClient.get("/organizations/me/loyalty-settings");
      if (settings) {
        setModuleEnabled(settings.moduleEnabled);
      }

      // Load card types (using loyalty programs as card types)
      const { data: programs } = await apiClient.get("/loyalty/programs");
      // Map programs to card types format for compatibility
      const mappedCardTypes = (programs || []).map((program: any) => {
        let validForDays = null;
        if (program.validFrom && program.validTo) {
          const fromDate = new Date(program.validFrom);
          const toDate = new Date(program.validTo);
          validForDays = Math.ceil((toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24));
        } else if (program.validTo) {
          const now = new Date();
          const toDate = new Date(program.validTo);
          validForDays = Math.ceil((toDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        }

        return {
          id: program.id,
          card_type: program.programType === "prepaid_package" ? "prepaid_package" : "stamp_reward",
          name: program.name || "",
          name_ar: program.nameAr || program.name || "", // Use nameAr if available, fallback to name
          description: program.description || "",
          description_ar: program.descriptionAr || program.description || "",
          services_count: program.totalCredits || null,
          package_price: program.packagePrice || null,
          visits_required: program.requiredVisits || null,
          free_visits_earned: program.freeVisits || null,
          valid_for_days: validForDays,
          is_active: program.isActive !== undefined ? program.isActive : true,
        };
      });
      setCardTypes(mappedCardTypes);
    } catch (error) {
      console.error("Error loading data:", error);
      toast.error(t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  const handleModuleToggle = async (enabled: boolean) => {
    if (!organizationId) return;

    try {
      setSavingSettings(true);

      await apiClient.patch("/organizations/me/loyalty-settings", {
        moduleEnabled: enabled,
      });

      setModuleEnabled(enabled);
      toast.success(t("loyaltyCards.settings.saved"));
    } catch (error) {
      console.error("Error updating settings:", error);
      toast.error(t("common.error"));
    } finally {
      setSavingSettings(false);
    }
  };

  const resetForm = () => {
    setFormData({
      card_type: "prepaid_package",
      name: "",
      name_ar: "",
      description: "",
      description_ar: "",
      services_count: "",
      package_price: "",
      visits_required: "",
      free_visits_earned: "1",
      valid_for_days: "",
    });
    setEditingCard(null);
  };

  const handleOpenDialog = (card?: LoyaltyCardType) => {
    if (card) {
      setEditingCard(card);
      setFormData({
        card_type: card.card_type,
        name: card.name,
        name_ar: card.name_ar,
        description: card.description || "",
        description_ar: card.description_ar || "",
        services_count: card.services_count?.toString() || "",
        package_price: card.package_price?.toString() || "",
        visits_required: card.visits_required?.toString() || "",
        free_visits_earned: card.free_visits_earned?.toString() || "1",
        valid_for_days: card.valid_for_days?.toString() || "",
      });
    } else {
      resetForm();
    }
    setDialogOpen(true);
  };

  // Prevent browser extensions from interfering with form inputs
  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    // Stop propagation to prevent extension scripts from accessing the event
    e.stopPropagation();
  };

  const handleInputBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.stopPropagation();
  };

  const handleSave = async () => {
    if (!organizationId) return;

    try {
      // Validate required fields
      if (!formData.name || !formData.name.trim()) {
        toast.error(i18n.language === "ar" 
          ? `${t("loyaltyCards.cardForm.nameEn")} مطلوب`
          : `${t("loyaltyCards.cardForm.nameEn")} is required`);
        return;
      }

      if (!formData.name_ar || !formData.name_ar.trim()) {
        toast.error(i18n.language === "ar"
          ? `${t("loyaltyCards.cardForm.nameAr")} مطلوب`
          : `${t("loyaltyCards.cardForm.nameAr")} is required`);
        return;
      }

      if (formData.card_type === "prepaid_package") {
        if (!formData.services_count || parseInt(formData.services_count) <= 0) {
          toast.error(i18n.language === "ar"
            ? `${t("loyaltyCards.cardForm.servicesCount")} مطلوب`
            : `${t("loyaltyCards.cardForm.servicesCount")} is required`);
          return;
        }
        if (!formData.package_price || parseFloat(formData.package_price) <= 0) {
          toast.error(i18n.language === "ar"
            ? `${t("loyaltyCards.cardForm.packagePrice")} مطلوب`
            : `${t("loyaltyCards.cardForm.packagePrice")} is required`);
          return;
        }
      } else {
        if (!formData.visits_required || parseInt(formData.visits_required) <= 0) {
          toast.error(i18n.language === "ar"
            ? `${t("loyaltyCards.cardForm.visitsRequired")} مطلوب`
            : `${t("loyaltyCards.cardForm.visitsRequired")} is required`);
          return;
        }
        if (!formData.free_visits_earned || parseInt(formData.free_visits_earned) <= 0) {
          toast.error(i18n.language === "ar"
            ? `${t("loyaltyCards.cardForm.freeVisitsEarned")} مطلوب`
            : `${t("loyaltyCards.cardForm.freeVisitsEarned")} is required`);
          return;
        }
      }

      const payload: any = {
        name: formData.name.trim(),
        nameAr: formData.name_ar?.trim() || undefined,
        description: formData.description?.trim() || undefined,
        descriptionAr: formData.description_ar?.trim() || undefined,
        programType: formData.card_type === "prepaid_package" ? "prepaid_package" : "punch_card",
      };

      if (formData.card_type === "prepaid_package") {
        payload.totalCredits = parseInt(formData.services_count);
        payload.packagePrice = parseFloat(formData.package_price);
        payload.requiredVisits = undefined;
        payload.freeVisits = undefined;
      } else {
        payload.requiredVisits = parseInt(formData.visits_required);
        payload.freeVisits = parseInt(formData.free_visits_earned);
        payload.totalCredits = undefined;
        payload.packagePrice = undefined;
      }

      if (formData.valid_for_days && formData.valid_for_days.trim()) {
        const days = parseInt(formData.valid_for_days);
        if (days > 0) {
          payload.validFrom = new Date().toISOString();
          payload.validTo = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
        }
      }

      if (editingCard) {
        await apiClient.patch(`/loyalty/programs/${editingCard.id}`, payload);
        toast.success(t("loyaltyCards.cardUpdated"));
      } else {
        await apiClient.post("/loyalty/programs", payload);
        toast.success(t("loyaltyCards.cardCreated"));
      }

      setDialogOpen(false);
      resetForm();
      loadData();
    } catch (error: any) {
      console.error("Error saving card:", error);
      const errorMessage = error?.response?.data?.message || error?.message || t("common.error");
      toast.error(errorMessage);
    }
  };

  const handleDelete = async () => {
    if (!cardToDelete) return;

    try {
      await apiClient.delete(`/loyalty/programs/${cardToDelete}`);

      toast.success(t("loyaltyCards.cardDeleted"));
      setDeleteDialogOpen(false);
      setCardToDelete(null);
      loadData();
    } catch (error) {
      console.error("Error deleting card:", error);
      toast.error(t("common.error"));
    }
  };

  const handleToggleActive = async (cardId: string, isActive: boolean) => {
    try {
      await apiClient.patch(`/loyalty/programs/${cardId}`, { isActive });

      toast.success(t("loyaltyCards.statusUpdated"));
      loadData();
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error(t("common.error"));
    }
  };

  if (loading) {
    return <div className="text-center py-8">{t("common.loading")}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Module Settings */}
      <Card>
        <CardHeader>
          <CardTitle>{t("loyaltyCards.settings.title")}</CardTitle>
          <CardDescription>{t("loyaltyCards.settings.description")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label>{t("loyaltyCards.settings.enableModule")}</Label>
              <p className="text-sm text-muted-foreground">
                {t("loyaltyCards.settings.moduleDescription")}
              </p>
            </div>
            <Switch
              checked={moduleEnabled}
              onCheckedChange={handleModuleToggle}
              disabled={savingSettings}
            />
          </div>
        </CardContent>
      </Card>

      {/* Card Types Management */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{t("loyaltyCards.cardTypes.title")}</CardTitle>
              <CardDescription>{t("loyaltyCards.cardTypes.description")}</CardDescription>
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => handleOpenDialog()}>
                  <Plus className="h-4 w-4 mr-2" />
                  {t("loyaltyCards.addCard")}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingCard ? t("loyaltyCards.editCard") : t("loyaltyCards.addCard")}
                  </DialogTitle>
                  <DialogDescription>
                    {t("loyaltyCards.cardForm.description")}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>{t("loyaltyCards.cardForm.cardType")}</Label>
                    <Select
                      value={formData.card_type}
                      onValueChange={(value: any) =>
                        setFormData({ ...formData, card_type: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="prepaid_package">
                          {t("loyaltyCards.types.prepaid")}
                        </SelectItem>
                        <SelectItem value="stamp_reward">
                          {t("loyaltyCards.types.stamp")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>{t("loyaltyCards.cardForm.nameEn")}</Label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        onFocus={handleInputFocus}
                        onBlur={handleInputBlur}
                        autoComplete="off"
                        data-1p-ignore="true"
                        data-lpignore="true"
                        data-form-type="other"
                        data-bwignore="true"
                        data-dashlane-ignore="true"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t("loyaltyCards.cardForm.nameAr")}</Label>
                      <Input
                        value={formData.name_ar}
                        onChange={(e) => setFormData({ ...formData, name_ar: e.target.value })}
                        onFocus={handleInputFocus}
                        onBlur={handleInputBlur}
                        autoComplete="off"
                        data-1p-ignore="true"
                        data-lpignore="true"
                        data-form-type="other"
                        data-bwignore="true"
                        data-dashlane-ignore="true"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>{t("loyaltyCards.cardForm.descriptionEn")}</Label>
                      <Textarea
                        value={formData.description}
                        onChange={(e) =>
                          setFormData({ ...formData, description: e.target.value })
                        }
                        onFocus={handleInputFocus}
                        onBlur={handleInputBlur}
                        autoComplete="off"
                        data-1p-ignore="true"
                        data-lpignore="true"
                        data-form-type="other"
                        data-bwignore="true"
                        data-dashlane-ignore="true"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t("loyaltyCards.cardForm.descriptionAr")}</Label>
                      <Textarea
                        value={formData.description_ar}
                        onChange={(e) =>
                          setFormData({ ...formData, description_ar: e.target.value })
                        }
                        onFocus={handleInputFocus}
                        onBlur={handleInputBlur}
                        autoComplete="off"
                        data-1p-ignore="true"
                        data-lpignore="true"
                        data-form-type="other"
                        data-bwignore="true"
                        data-dashlane-ignore="true"
                      />
                    </div>
                  </div>

                  {formData.card_type === "prepaid_package" ? (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>{t("loyaltyCards.cardForm.servicesCount")}</Label>
                        <Input
                          type="number"
                          value={formData.services_count}
                          onChange={(e) =>
                            setFormData({ ...formData, services_count: e.target.value })
                          }
                          onFocus={handleInputFocus}
                          onBlur={handleInputBlur}
                          autoComplete="off"
                          data-1p-ignore
                          data-lpignore="true"
                          data-form-type="other"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>{t("loyaltyCards.cardForm.packagePrice")}</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={formData.package_price}
                          onChange={(e) =>
                            setFormData({ ...formData, package_price: e.target.value })
                          }
                          onFocus={handleInputFocus}
                          onBlur={handleInputBlur}
                          autoComplete="off"
                          data-1p-ignore
                          data-lpignore="true"
                          data-form-type="other"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>{t("loyaltyCards.cardForm.visitsRequired")}</Label>
                        <Input
                          type="number"
                          value={formData.visits_required}
                          onChange={(e) =>
                            setFormData({ ...formData, visits_required: e.target.value })
                          }
                          onFocus={handleInputFocus}
                          onBlur={handleInputBlur}
                          autoComplete="off"
                          data-1p-ignore
                          data-lpignore="true"
                          data-form-type="other"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>{t("loyaltyCards.cardForm.freeVisitsEarned")}</Label>
                        <Input
                          type="number"
                          value={formData.free_visits_earned}
                          onChange={(e) =>
                            setFormData({ ...formData, free_visits_earned: e.target.value })
                          }
                          onFocus={handleInputFocus}
                          onBlur={handleInputBlur}
                          autoComplete="off"
                          data-1p-ignore
                          data-lpignore="true"
                          data-form-type="other"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>{t("loyaltyCards.cardForm.validForDays")}</Label>
                    <Input
                      type="number"
                      value={formData.valid_for_days}
                      onChange={(e) =>
                        setFormData({ ...formData, valid_for_days: e.target.value })
                      }
                      placeholder={t("loyaltyCards.cardForm.validForDaysPlaceholder")}
                      onFocus={handleInputFocus}
                      onBlur={handleInputBlur}
                      autoComplete="off"
                      data-1p-ignore
                      data-lpignore="true"
                      data-form-type="other"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setDialogOpen(false);
                        resetForm();
                      }}
                    >
                      {t("common.cancel")}
                    </Button>
                    <Button onClick={handleSave}>{t("common.save")}</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {cardTypes.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                {t("loyaltyCards.noCards")}
              </p>
            ) : (
              cardTypes.map((card) => (
                <Card key={card.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="p-3 rounded-lg bg-primary/10">
                          {card.card_type === "prepaid_package" ? (
                            <CreditCard className="h-6 w-6 text-primary" />
                          ) : (
                            <Stamp className="h-6 w-6 text-primary" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold">
                              {i18n.language === "ar" ? card.name_ar : card.name}
                            </h3>
                            <span
                              className={`text-xs px-2 py-1 rounded-full ${
                                card.is_active
                                  ? "bg-green-100 text-green-800"
                                  : "bg-gray-100 text-gray-800"
                              }`}
                            >
                              {card.is_active ? t("common.active") : t("common.inactive")}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">
                            {i18n.language === "ar" ? card.description_ar : card.description}
                          </p>
                          <div className="flex gap-4 text-sm">
                            {card.card_type === "prepaid_package" ? (
                              <>
                                <span>
                                  {t("loyaltyCards.servicesCount")}: {card.services_count}
                                </span>
                                <span>
                                  {t("loyaltyCards.price")}: {formatCurrency(card.package_price)}
                                </span>
                              </>
                            ) : (
                              <>
                                <span>
                                  {t("loyaltyCards.visitsRequired")}: {card.visits_required}
                                </span>
                                <span>
                                  {t("loyaltyCards.freeVisits")}: {card.free_visits_earned}
                                </span>
                              </>
                            )}
                            {card.valid_for_days && (
                              <span>
                                {t("loyaltyCards.validFor")}: {card.valid_for_days}{" "}
                                {t("loyaltyCards.days")}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={card.is_active}
                          onCheckedChange={(checked) => handleToggleActive(card.id, checked)}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenDialog(card)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setCardToDelete(card.id);
                            setDeleteDialogOpen(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("loyaltyCards.deleteConfirm")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("loyaltyCards.deleteWarning")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setCardToDelete(null)}>
              {t("common.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>{t("common.delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default LoyaltyCardsManagement;
