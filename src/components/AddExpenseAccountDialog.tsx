import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { Loader2 } from "lucide-react";

interface AddExpenseAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (accountId: string) => void;
}

export function AddExpenseAccountDialog({
  open,
  onOpenChange,
  onSuccess,
}: AddExpenseAccountDialogProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isMobile = useIsMobile();

  const [loading, setLoading] = useState(false);
  const [accountCode, setAccountCode] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNameAr, setAccountNameAr] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");

  const resetForm = () => {
    setAccountCode("");
    setAccountName("");
    setAccountNameAr("");
    setDescription("");
    setDescriptionAr("");
  };

  const handleSubmit = async () => {
    if (!accountCode || !accountName || !accountNameAr) {
      toast.error(t("accounting.expenses.messages.fillRequired"));
      return;
    }

    setLoading(true);
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user?.id)
        .single();

      if (!profile) {
        toast.error(t("accounting.expenses.messages.saveError"));
        return;
      }

      // التحقق من عدم تكرار رمز الحساب
      const { data: existingAccount } = await supabase
        .from("accounts")
        .select("id")
        .eq("organization_id", profile.organization_id)
        .eq("account_code", accountCode)
        .maybeSingle();

      if (existingAccount) {
        toast.error(t("accounting.accounts.messages.codeExists"));
        return;
      }

      const { data: newAccount, error } = await supabase
        .from("accounts")
        .insert({
          organization_id: profile.organization_id,
          account_code: accountCode,
          account_name: accountName,
          account_name_ar: accountNameAr,
          account_type: "expense",
          description: description || null,
          description_ar: descriptionAr || null,
          is_system_account: false,
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;

      toast.success(t("accounting.accounts.messages.createSuccess"));
      resetForm();
      onOpenChange(false);
      onSuccess(newAccount.id);
    } catch (error) {
      console.error("Error creating expense account:", error);
      toast.error(t("accounting.expenses.messages.saveError"));
    } finally {
      setLoading(false);
    }
  };

  const content = (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="account_code">{t("accounting.accounts.form.code")} *</Label>
        <Input
          id="account_code"
          value={accountCode}
          onChange={(e) => setAccountCode(e.target.value)}
          placeholder="5XXX"
          disabled={loading}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="account_name">{t("accounting.accounts.form.nameEn")} *</Label>
        <Input
          id="account_name"
          value={accountName}
          onChange={(e) => setAccountName(e.target.value)}
          disabled={loading}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="account_name_ar">{t("accounting.accounts.form.nameAr")} *</Label>
        <Input
          id="account_name_ar"
          value={accountNameAr}
          onChange={(e) => setAccountNameAr(e.target.value)}
          disabled={loading}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">{t("accounting.accounts.form.descriptionEn")}</Label>
        <Input
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={loading}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description_ar">{t("accounting.accounts.form.descriptionAr")}</Label>
        <Input
          id="description_ar"
          value={descriptionAr}
          onChange={(e) => setDescriptionAr(e.target.value)}
          disabled={loading}
        />
      </div>
    </div>
  );

  const footer = (
    <div className="flex gap-2">
      <Button
        variant="outline"
        onClick={() => {
          resetForm();
          onOpenChange(false);
        }}
        disabled={loading}
        className="flex-1"
      >
        {t("common.cancel")}
      </Button>
      <Button onClick={handleSubmit} disabled={loading} className="flex-1">
        {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
        {t("common.save")}
      </Button>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{t("accounting.accounts.addExpenseAccount")}</DrawerTitle>
            <DrawerDescription>{t("accounting.accounts.addExpenseAccountDesc")}</DrawerDescription>
          </DrawerHeader>
          <div className="px-4 pb-4">{content}</div>
          <DrawerFooter>{footer}</DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("accounting.accounts.addExpenseAccount")}</DialogTitle>
          <DialogDescription>{t("accounting.accounts.addExpenseAccountDesc")}</DialogDescription>
        </DialogHeader>
        {content}
        <DialogFooter>{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
