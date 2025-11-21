import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToast } from "@/hooks/use-toast";
import { useAccounts } from "@/hooks/useAccounts";
import { organizationsApi } from "@/api/organizationsApi";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Loader2, Wallet, CreditCard, Building2 } from "lucide-react";

export default function PaymentMethodSettings() {
  const { t } = useTranslation();
  const { organizationId } = useAuthStore();
  const { toast } = useToast();
  const { data: allAccounts = [], isLoading: accountsLoading } = useAccounts();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    default_cash_account_id: "",
    default_card_account_id: "",
    default_bank_account_id: "",
  });

  // Filter accounts for all active Asset accounts
  const accounts = allAccounts.filter(
    (acc) => acc.type === "asset" && acc.isActive
  );

  useEffect(() => {
    if (organizationId) {
      loadSettings();
    }
  }, [organizationId]);

  const loadSettings = async () => {
    if (!organizationId) return;

    setLoading(true);
    try {
      // تحميل الإعدادات الحالية من Backend API
      const org = await organizationsApi.getMyOrganization();

      if (org) {
        setSettings({
          default_cash_account_id: org.defaultCashAccountId || "",
          default_card_account_id: org.defaultCardAccountId || "",
          default_bank_account_id: org.defaultBankAccountId || "",
        });
      }
    } catch (error: any) {
      console.error("Error loading settings:", error);
      toast({
        title: t("common.error"),
        description: error.message || t("settings.loadError"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!organizationId) return;

    setSaving(true);
    try {
      // تحديث الإعدادات باستخدام Backend API
      await organizationsApi.update(organizationId, {
        defaultCashAccountId: settings.default_cash_account_id || null,
        defaultCardAccountId: settings.default_card_account_id || null,
        defaultBankAccountId: settings.default_bank_account_id || null,
      });

      toast({
        title: t("common.success"),
        description: t("settings.saveSuccess"),
      });
    } catch (error: any) {
      console.error("Error saving settings:", error);
      toast({
        title: t("common.error"),
        description: error.message || error?.response?.data?.message || t("settings.saveError"),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading || accountsLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wallet className="h-5 w-5" />
          {t("settings.paymentMethods")}
        </CardTitle>
        <CardDescription>{t("settings.paymentMethodsDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* النقد */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Wallet className="h-4 w-4" />
            {t("payments.methods.cash")}
          </Label>
          <Select
            value={settings.default_cash_account_id}
            onValueChange={(value) =>
              setSettings({ ...settings, default_cash_account_id: value })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder={t("settings.selectAccount")} />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  {account.code} - {account.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* البطاقة */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            {t("payments.methods.card")}
          </Label>
          <Select
            value={settings.default_card_account_id}
            onValueChange={(value) =>
              setSettings({ ...settings, default_card_account_id: value })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder={t("settings.selectAccount")} />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  {account.code} - {account.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* التحويل البنكي */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            {t("payments.methods.bank")}
          </Label>
          <Select
            value={settings.default_bank_account_id}
            onValueChange={(value) =>
              setSettings({ ...settings, default_bank_account_id: value })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder={t("settings.selectAccount")} />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  {account.code} - {account.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button onClick={handleSave} disabled={saving} className="w-full">
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {t("common.save")}
        </Button>
      </CardContent>
    </Card>
  );
}
