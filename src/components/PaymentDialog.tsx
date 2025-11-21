import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToast } from "@/hooks/use-toast";
import { useCurrency } from "@/hooks/useCurrency";
import { paymentsApi } from "@/api/paymentsApi";
import { organizationsApi } from "@/api/organizationsApi";
import { PaymentMethod } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Wallet, CreditCard, Banknote, Building2, X, Delete } from "lucide-react";

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: string;
  invoiceNumber: string;
  totalAmount: number;
  paidAmount: number;
  onSuccess: () => void;
}

interface PaymentEntry {
  id: string;
  method: PaymentMethod;
  amount: number;
}

export default function PaymentDialog({
  open,
  onOpenChange,
  invoiceId,
  invoiceNumber,
  totalAmount,
  paidAmount,
  onSuccess,
}: PaymentDialogProps) {
  const { t } = useTranslation();
  const { organizationId } = useAuthStore();
  const { toast } = useToast();
  const { currency, formatCurrency } = useCurrency();

  const [loading, setLoading] = useState(false);
  const [amount, setAmount] = useState("");
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [paymentAccounts, setPaymentAccounts] = useState<{
    cash: string | null;
    card: string | null;
    bank: string | null;
  }>({ cash: null, card: null, bank: null });

  const remainingAmount = Math.max(0, Number((totalAmount - paidAmount - payments.reduce((sum, p) => sum + p.amount, 0)).toFixed(2)));
  
  // Check if amount is valid and greater than 0
  const trimmedAmount = amount?.trim() || "";
  const amountValue = trimmedAmount ? Number(parseFloat(trimmedAmount).toFixed(2)) : 0;
  const isValidAmount = Boolean(
    trimmedAmount && 
    trimmedAmount !== "0" &&
    !isNaN(amountValue) && 
    amountValue > 0 && 
    amountValue <= remainingAmount
  );

  useEffect(() => {
    if (open) {
      loadPaymentAccounts();
      setAmount("");
      setPayments([]);
    }
  }, [open]);

  const loadPaymentAccounts = async () => {
    if (!organizationId) return;

    try {
      const org = await organizationsApi.getMyOrganization();

      if (org) {
        const accounts = {
          cash: org.defaultCashAccountId || null,
          card: org.defaultCardAccountId || null,
          bank: org.defaultBankAccountId || null,
        };
        setPaymentAccounts(accounts);
        console.log("Payment accounts loaded:", accounts);
      }
    } catch (error) {
      console.error("Error loading payment accounts:", error);
      // Don't show error toast, just log it - accounts might not be configured yet
    }
  };

  const handleNumberClick = (num: string) => {
    if (num === "." && amount.includes(".")) return;
    setAmount((prev) => prev + num);
  };

  const handleClear = () => {
    setAmount("");
  };

  const handleBackspace = () => {
    setAmount((prev) => prev.slice(0, -1));
  };

  const addPayment = (methodType: "cash" | "card" | "bank") => {
    const accountId = paymentAccounts[methodType];
    
    if (!accountId) {
      toast({
        title: t("payments.error"),
        description: t("payments.accountNotConfigured"),
        variant: "destructive",
      });
      return;
    }

    const paymentAmount = Number(parseFloat(amount).toFixed(2));
    
    if (!amount || isNaN(paymentAmount) || paymentAmount <= 0) {
      toast({
        title: t("payments.error"),
        description: t("payments.invalidAmount"),
        variant: "destructive",
      });
      return;
    }

    if (paymentAmount > remainingAmount) {
      toast({
        title: t("payments.error"),
        description: t("payments.exceedsRemaining"),
        variant: "destructive",
      });
      return;
    }

    // Convert method type to PaymentMethod enum
    let method: PaymentMethod;
    if (methodType === "cash") {
      method = PaymentMethod.CASH;
    } else if (methodType === "card") {
      method = PaymentMethod.CARD;
    } else {
      method = PaymentMethod.BANK_TRANSFER;
    }

    setPayments([
      ...payments,
      {
        id: crypto.randomUUID(),
        method,
        amount: paymentAmount,
      },
    ]);
    setAmount("");
  };

  const removePayment = (id: string) => {
    setPayments(payments.filter((p) => p.id !== id));
  };

  const handleSubmit = async () => {
    if (payments.length === 0) {
      toast({
        title: t("payments.error"),
        description: t("payments.noPayments"),
        variant: "destructive",
      });
      return;
    }

    if (!organizationId) {
      toast({
        title: t("payments.error"),
        description: "Organization not found",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Create all payments using Backend API
      // Backend API will:
      // - Validate invoice and amounts
      // - Update invoice status (pending/partial/paid)
      // - Create accounting entries (Debit Cash/Bank, Credit AR)
      const paymentPromises = payments.map((payment) =>
        paymentsApi.create({
          invoiceId,
          amount: payment.amount,
          method: payment.method,
          paymentDate: new Date().toISOString(),
        })
      );

      await Promise.all(paymentPromises);

      toast({
        title: t("payments.success"),
        description: t("payments.paymentRecorded"),
      });

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error recording payment:", error);
      toast({
        title: t("payments.error"),
        description: error.message || error?.response?.data?.message || t("payments.recordError"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getMethodIcon = (method: PaymentMethod) => {
    switch (method) {
      case PaymentMethod.CASH:
        return <Wallet className="h-4 w-4" />;
      case PaymentMethod.CARD:
        return <CreditCard className="h-4 w-4" />;
      case PaymentMethod.BANK_TRANSFER:
        return <Building2 className="h-4 w-4" />;
      default:
        return <Wallet className="h-4 w-4" />;
    }
  };

  const getMethodLabel = (method: PaymentMethod) => {
    switch (method) {
      case PaymentMethod.CASH:
        return t("payments.methods.cash");
      case PaymentMethod.CARD:
        return t("payments.methods.card");
      case PaymentMethod.BANK_TRANSFER:
        return t("payments.methods.bank");
      default:
        return t("payments.methods.cash");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <Wallet className="h-4 w-4 sm:h-5 sm:w-5" />
            {t("payments.receivePayment")}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 sm:space-y-4">
          {/* معلومات الفاتورة */}
          <div className="bg-muted/50 rounded-lg p-3 sm:p-4 space-y-2">
            <div className="flex justify-between text-xs sm:text-sm">
              <span className="text-muted-foreground">{t("invoices.invoiceNumber")}:</span>
              <span className="font-medium">{invoiceNumber}</span>
            </div>
            <div className="flex justify-between text-xs sm:text-sm">
              <span className="text-muted-foreground">{t("payments.totalAmount")}:</span>
              <span className="font-medium">{formatCurrency(totalAmount)}</span>
            </div>
            <div className="flex justify-between text-xs sm:text-sm">
              <span className="text-muted-foreground">{t("payments.alreadyPaid")}:</span>
              <span className="font-medium text-green-600">{formatCurrency(paidAmount)}</span>
            </div>
            <div className="flex justify-between text-sm sm:text-base font-bold border-t pt-2">
              <span>{t("payments.remaining")}:</span>
              <span className="text-primary">{formatCurrency(remainingAmount)}</span>
            </div>
          </div>

          {/* الدفعات المضافة */}
          {payments.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs sm:text-sm font-medium">{t("payments.addedPayments")}:</p>
              {payments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between bg-muted/50 rounded p-2"
                >
                  <div className="flex items-center gap-2">
                    {getMethodIcon(payment.method)}
                    <span className="text-xs sm:text-sm">{getMethodLabel(payment.method)}</span>
                    <span className="text-xs sm:text-sm font-medium">{formatCurrency(payment.amount)}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removePayment(payment.id)}
                    className="h-7 w-7 sm:h-8 sm:w-8 p-0"
                  >
                    <X className="h-3 w-3 sm:h-4 sm:w-4" />
                  </Button>
                </div>
              ))}
              <div className="flex justify-between font-medium pt-2 border-t text-xs sm:text-sm">
                <span>{t("payments.totalPending")}:</span>
                <span>{formatCurrency(payments.reduce((sum, p) => sum + p.amount, 0))}</span>
              </div>
            </div>
          )}

          {/* شاشة الآلة الحاسبة */}
          <div className="space-y-2 sm:space-y-3">
            {/* زر تعبئة المتبقي */}
            {remainingAmount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAmount(remainingAmount.toFixed(2))}
                className="w-full text-xs sm:text-sm h-8 sm:h-9"
              >
                <Banknote className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                {t("payments.quickFillRemaining")} ({formatCurrency(remainingAmount)})
              </Button>
            )}
            
            <div className="bg-background border-2 border-primary/20 rounded-lg p-3 sm:p-4 text-center">
              <p className="text-[10px] sm:text-xs text-muted-foreground mb-1">{t("payments.enterAmount")}</p>
              <div className="flex items-center justify-center gap-1">
                <input
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => {
                    const value = e.target.value.replace(/[^0-9.]/g, "");
                    if (value.split(".").length <= 2) {
                      setAmount(value);
                    }
                  }}
                  placeholder="0"
                  className="text-xl sm:text-3xl font-bold font-mono bg-transparent border-none outline-none text-center w-full"
                />
                <span className="text-xl sm:text-3xl font-bold font-mono">{currency.symbol}</span>
              </div>
            </div>

            {/* لوحة الأرقام */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {["7", "8", "9", "4", "5", "6", "1", "2", "3", ".", "0", "⌫"].map((key) => (
                <Button
                  key={key}
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    if (key === "⌫") handleBackspace();
                    else handleNumberClick(key);
                  }}
                  className="h-10 sm:h-12 text-base sm:text-lg font-semibold"
                >
                  {key === "⌫" ? <Delete className="h-4 w-4 sm:h-5 sm:w-5" /> : key}
                </Button>
              ))}
            </div>

            {/* أزرار طرق الدفع */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 pt-2">
              <Button
                onClick={() => addPayment("cash")}
                disabled={!paymentAccounts.cash || !isValidAmount}
                className="h-12 sm:h-14 flex-col gap-0.5 sm:gap-1"
                variant="default"
              >
                <Wallet className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="text-[10px] sm:text-xs">{t("payments.methods.cash")}</span>
              </Button>
              <Button
                onClick={() => addPayment("card")}
                disabled={!paymentAccounts.card || !isValidAmount}
                className="h-12 sm:h-14 flex-col gap-0.5 sm:gap-1"
                variant="default"
              >
                <CreditCard className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="text-[10px] sm:text-xs">{t("payments.methods.card")}</span>
              </Button>
              <Button
                onClick={() => addPayment("bank")}
                disabled={!paymentAccounts.bank || !isValidAmount}
                className="h-12 sm:h-14 flex-col gap-0.5 sm:gap-1"
                variant="default"
              >
                <Building2 className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="text-[10px] sm:text-xs">{t("payments.methods.bank")}</span>
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 flex-col sm:flex-row">
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            disabled={loading}
            className="w-full sm:w-auto text-sm h-9 sm:h-10"
          >
            {t("common.cancel")}
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || payments.length === 0}
            className="flex-1 text-sm h-9 sm:h-10"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
                {t("common.loading")}
              </>
            ) : (
              t("payments.confirmPayment")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
