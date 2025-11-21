import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/hooks/useCurrency";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Loader2,
  CreditCard,
  Banknote,
  Building2,
  ChevronDown,
  Camera,
  Upload,
  CalendarIcon,
  X,
  Plus,
} from "lucide-react";
import { format } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { AddExpenseAccountDialog } from "./AddExpenseAccountDialog";

interface ExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expenseId?: string | null;
  onSuccess: () => void;
}

interface ExpenseCategory {
  id: string;
  account_name: string;
  account_name_ar: string;
  account_code: string;
}

interface PaymentAccount {
  id: string;
  account_name: string;
  account_name_ar: string;
  account_code: string;
}

type PaymentMethodType = "cash" | "bank_transfer" | "cheque" | "credit_card";

export function ExpenseDialog({
  open,
  onOpenChange,
  expenseId,
  onSuccess,
}: ExpenseDialogProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const isMobile = useIsMobile();
  const isRTL = i18n.language === "ar";

  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAccount[]>([]);
  
  // Form state
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>("cash");
  const [paymentAccountId, setPaymentAccountId] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [vendorPhone, setVendorPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [expenseDate, setExpenseDate] = useState<Date>(new Date());
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [vendorExpanded, setVendorExpanded] = useState(false);
  const [addAccountDialogOpen, setAddAccountDialogOpen] = useState(false);

  useEffect(() => {
    if (open) {
      loadCategories();
      loadPaymentAccounts();
      if (expenseId) {
        loadExpense(expenseId);
      } else {
        resetForm();
      }
    }
  }, [open, expenseId]);

  const loadCategories = async () => {
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user?.id)
        .single();

      if (!profile) return;

      const { data, error } = await supabase
        .from("accounts")
        .select("id, account_name, account_name_ar, account_code")
        .eq("organization_id", profile.organization_id)
        .eq("account_type", "expense")
        .eq("is_active", true)
        .order("account_name");

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error("Error loading categories:", error);
    }
  };

  const handleAddAccountSuccess = async (accountId: string) => {
    await loadCategories();
    setCategoryId(accountId);
    toast.success(t("accounting.accounts.messages.accountAdded"));
  };

  const loadPaymentAccounts = async () => {
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user?.id)
        .single();

      if (!profile) return;

      const { data, error } = await supabase
        .from("accounts")
        .select("id, account_name, account_name_ar, account_code")
        .eq("organization_id", profile.organization_id)
        .eq("is_active", true)
        .in("account_code", ["1100", "1200"])
        .order("account_code");

      if (error) throw error;
      setPaymentAccounts(data || []);

      // Set default account
      if (data && data.length > 0 && !paymentAccountId) {
        const defaultAccount = paymentMethod === "cash" 
          ? data.find(a => a.account_code === "1100")
          : data.find(a => a.account_code === "1200");
        
        if (defaultAccount) {
          setPaymentAccountId(defaultAccount.id);
        }
      }
    } catch (error) {
      console.error("Error loading payment accounts:", error);
    }
  };

  const loadExpense = async (id: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("expenses")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      if (data) {
        setCategoryId(data.expense_category_id);
        setAmount(data.amount.toString());
        setDescription(data.description);
        setPaymentMethod(data.payment_method);
        setPaymentAccountId(data.paid_from_account_id);
        setVendorName(data.vendor_name || "");
        setVendorPhone(data.vendor_phone || "");
        setNotes(data.notes || "");
        setExpenseDate(new Date(data.expense_date));
        if (data.receipt_url) {
          setReceiptPreview(data.receipt_url);
        }
      }
    } catch (error) {
      console.error("Error loading expense:", error);
      toast.error(t("accounting.expenses.messages.loadError"));
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setCategoryId("");
    setAmount("");
    setDescription("");
    setPaymentMethod("cash");
    setPaymentAccountId("");
    setVendorName("");
    setVendorPhone("");
    setNotes("");
    setExpenseDate(new Date());
    setReceiptFile(null);
    setReceiptPreview(null);
    setVendorExpanded(false);
  };

  const handlePaymentMethodChange = (method: PaymentMethodType) => {
    setPaymentMethod(method);
    // Auto-select appropriate account
    const defaultAccount = method === "cash"
      ? paymentAccounts.find(a => a.account_code === "1100")
      : paymentAccounts.find(a => a.account_code === "1200");
    
    if (defaultAccount) {
      setPaymentAccountId(defaultAccount.id);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setReceiptFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setReceiptPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadReceipt = async (expenseId: string): Promise<string | null> => {
    if (!receiptFile || !user) return null;

    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user.id)
        .single();

      if (!profile) return null;

      const fileExt = receiptFile.name.split(".").pop();
      const fileName = `${expenseId}.${fileExt}`;
      const filePath = `${profile.organization_id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("expense-receipts")
        .upload(filePath, receiptFile, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("expense-receipts")
        .getPublicUrl(filePath);

      return urlData.publicUrl;
    } catch (error) {
      console.error("Error uploading receipt:", error);
      return null;
    }
  };

  const handleSubmit = async () => {
    if (loading) return;
    if (!categoryId || !amount || !description || !paymentAccountId) {
      toast.error(t("common.error"), {
        description: t("accounting.expenses.messages.createError"),
      });
      return;
    }

    try {
      setLoading(true);

      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user?.id)
        .single();

      if (!profile) throw new Error("Organization not found");

      const expenseData: any = {
        expense_category_id: categoryId,
        amount: parseFloat(amount),
        description: description.trim(),
        description_ar: isRTL ? description.trim() : null,
        payment_method: paymentMethod,
        paid_from_account_id: paymentAccountId,
        vendor_name: vendorName.trim() || null,
        vendor_phone: vendorPhone.trim() || null,
        notes: notes.trim() || null,
        expense_date: format(expenseDate, "yyyy-MM-dd"),
        organization_id: profile.organization_id,
        status: "approved", // Set to approved directly to trigger accounting entry
        created_by: user?.id,
        approved_by: user?.id,
        approved_at: new Date().toISOString(),
      };

      let expenseResult;
      if (expenseId) {
        const { data, error } = await supabase
          .from("expenses")
          .update(expenseData)
          .eq("id", expenseId)
          .select()
          .single();

        if (error) throw error;
        expenseResult = data;
      } else {
        const { data, error } = await supabase
          .from("expenses")
          .insert(expenseData)
          .select()
          .single();

        if (error) throw error;
        expenseResult = data;
      }

      // Upload receipt if provided
      if (receiptFile && expenseResult) {
        const receiptUrl = await uploadReceipt(expenseResult.id);
        if (receiptUrl) {
          await supabase
            .from("expenses")
            .update({ receipt_url: receiptUrl })
            .eq("id", expenseResult.id);
        }
      }

      toast.success(t("common.success"), {
        description: expenseId 
          ? t("accounting.expenses.messages.updateSuccess")
          : t("accounting.expenses.messages.createSuccess"),
      });

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error saving expense:", error);
      toast.error(t("common.error"), {
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const getPaymentMethodIcon = (method: PaymentMethodType) => {
    switch (method) {
      case "cash":
        return <Banknote className="w-4 h-4" />;
      case "credit_card":
        return <CreditCard className="w-4 h-4" />;
      default:
        return <Building2 className="w-4 h-4" />;
    }
  };

  const content = (
    <div className="space-y-6">
      {/* Category Selection */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>{t("accounting.expenses.form.category")}</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setAddAccountDialogOpen(true)}
            className="h-8"
          >
            <Plus className="w-4 h-4 mr-1" />
            {t("accounting.accounts.addNew")}
          </Button>
        </div>
        <Select value={categoryId} onValueChange={setCategoryId}>
          <SelectTrigger>
            <SelectValue placeholder={t("accounting.expenses.form.selectCategory")} />
          </SelectTrigger>
          <SelectContent>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>
                {isRTL ? cat.account_name_ar : cat.account_name} ({cat.account_code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Amount Input */}
      <div className="space-y-2">
        <Label htmlFor="amount">{t("accounting.expenses.form.amount")}</Label>
        <Input
          id="amount"
          type="number"
          min="0"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          className="text-right text-lg"
        />
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label>{t("accounting.expenses.form.description")}</Label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t("accounting.expenses.form.descriptionPlaceholder")}
          rows={3}
        />
      </div>

      {/* Date */}
      <div className="space-y-2">
        <Label>{t("accounting.expenses.form.date")}</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-full justify-start text-left font-normal",
                !expenseDate && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {expenseDate ? (
                format(expenseDate, "PPP", { locale: isRTL ? ar : enUS })
              ) : (
                <span>{t("accounting.expenses.form.date")}</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={expenseDate}
              onSelect={(date) => date && setExpenseDate(date)}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* Payment Method */}
      <div className="space-y-2">
        <Label>{t("accounting.expenses.form.paymentMethod")}</Label>
        <div className="grid grid-cols-3 gap-2">
          {(["cash", "credit_card", "bank_transfer"] as PaymentMethodType[]).map((method) => (
            <Button
              key={method}
              type="button"
              variant={paymentMethod === method ? "default" : "outline"}
              onClick={() => handlePaymentMethodChange(method)}
              className="flex-col h-auto py-3"
            >
              {getPaymentMethodIcon(method)}
              <span className="mt-1 text-xs">
                {t(`accounting.expenses.paymentMethods.${method}`)}
              </span>
            </Button>
          ))}
        </div>
      </div>

      {/* Payment Account */}
      <div className="space-y-2">
        <Label>{t("accounting.expenses.form.paymentAccount")}</Label>
        <Select value={paymentAccountId} onValueChange={setPaymentAccountId}>
          <SelectTrigger>
            <SelectValue placeholder={t("accounting.expenses.form.selectAccount")} />
          </SelectTrigger>
          <SelectContent>
            {paymentAccounts.map((account) => (
              <SelectItem key={account.id} value={account.id}>
                {isRTL ? account.account_name_ar : account.account_name} ({account.account_code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Vendor Information (Collapsible) */}
      <Collapsible open={vendorExpanded} onOpenChange={setVendorExpanded}>
        <CollapsibleTrigger asChild>
          <Button variant="outline" className="w-full justify-between">
            {t("accounting.expenses.form.vendor")}
            <ChevronDown className={cn("h-4 w-4 transition-transform", vendorExpanded && "rotate-180")} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label>{t("accounting.expenses.form.vendorName")}</Label>
            <Input
              value={vendorName}
              onChange={(e) => setVendorName(e.target.value)}
              placeholder={t("accounting.expenses.form.vendorName")}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("accounting.expenses.form.vendorPhone")}</Label>
            <Input
              value={vendorPhone}
              onChange={(e) => setVendorPhone(e.target.value)}
              placeholder={t("accounting.expenses.form.vendorPhone")}
            />
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Receipt Upload */}
      <div className="space-y-2">
        <Label>{t("accounting.expenses.form.receipt")} ({t("common.optional")})</Label>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => document.getElementById("receipt-upload")?.click()}
            className="flex-1"
          >
            <Upload className="w-4 h-4 mr-2" />
            {t("accounting.expenses.form.uploadReceipt")}
          </Button>
          <input
            id="receipt-upload"
            type="file"
            accept="image/*,.pdf"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
        {receiptPreview && (
          <div className="relative">
            <img src={receiptPreview} alt="Receipt" className="w-full h-32 object-cover rounded-md" />
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="absolute top-2 right-2"
              onClick={() => {
                setReceiptFile(null);
                setReceiptPreview(null);
              }}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Notes */}
      <div className="space-y-2">
        <Label>{t("accounting.expenses.form.notes")} ({t("common.optional")})</Label>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={t("accounting.expenses.form.notes")}
          rows={2}
        />
      </div>
    </div>
  );

  const footer = (
    <>
      <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
        {t("common.cancel")}
      </Button>
      <Button onClick={handleSubmit} disabled={loading}>
        {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
        {expenseId ? t("common.save") : t("common.create")}
      </Button>
    </>
  );

  if (isMobile) {
    return (
      <>
        <Drawer open={open} onOpenChange={onOpenChange}>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>
                {expenseId ? t("accounting.expenses.editExpense") : t("accounting.expenses.addExpense")}
              </DrawerTitle>
            </DrawerHeader>
            <div className="px-4 pb-4 max-h-[80vh] overflow-y-auto">{content}</div>
            <DrawerFooter className="flex-row gap-2">{footer}</DrawerFooter>
          </DrawerContent>
        </Drawer>
        <AddExpenseAccountDialog
          open={addAccountDialogOpen}
          onOpenChange={setAddAccountDialogOpen}
          onSuccess={handleAddAccountSuccess}
        />
      </>
    );
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {expenseId ? t("accounting.expenses.editExpense") : t("accounting.expenses.addExpense")}
            </DialogTitle>
          </DialogHeader>
          {content}
          <DialogFooter>{footer}</DialogFooter>
        </DialogContent>
      </Dialog>
      <AddExpenseAccountDialog
        open={addAccountDialogOpen}
        onOpenChange={setAddAccountDialogOpen}
        onSuccess={handleAddAccountSuccess}
      />
    </>
  );
}
