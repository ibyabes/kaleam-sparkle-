import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToast } from "@/hooks/use-toast";
import { useCurrency } from "@/hooks/useCurrency";
import { invoicesApi } from "@/api/invoicesApi";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Printer, Loader2, FileText, Wallet, Gift } from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import PaymentDialog from "@/components/PaymentDialog";

interface InvoiceData {
  id: string;
  invoice_number: string;
  created_at: string;
  status: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  work_order_id: string | null;
  loyalty_card_id: string | null;
  loyalty_discount_amount: number | null;
  customers: {
    name: string | null;
    phone: string;
    email: string | null;
    address: string | null;
  };
  organizations: {
    company_name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
    tax_number: string | null;
    logo_url: string | null;
    tax_percentage: number | null;
  };
  work_orders: {
    work_order_number: string;
    items?: Array<{
      id: string;
      serviceName: string;
      price: number;
      taxPercent: number;
      workOrderItem?: {
        vehicleTypePriceUsed: string;
      };
    }>;
  } | null;
  items?: Array<{
    id: string;
    serviceName: string;
    price: number;
    taxPercent: number;
    workOrderItem?: {
      vehicleTypePriceUsed: string;
    };
  }>;
  customer_loyalty_cards?: {
    id: string;
    card_type_id: string;
    loyalty_card_types: {
      name: string;
      name_ar: string;
      card_type: string;
    };
  } | null;
}

export default function InvoiceDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const printRef = useRef<HTMLDivElement>(null);

  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const { currency, formatCurrency } = useCurrency();
  const [payments, setPayments] = useState<any[]>([]);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState({
    paid: 0,
    remaining: 0,
    status: "pending",
  });

  const { organizationId } = useAuthStore();

  useEffect(() => {
    if (id && organizationId) {
      loadInvoice();
    }
  }, [id, organizationId]);

  useEffect(() => {
    if (invoice && id) {
      loadPayments();
    }
  }, [invoice, id]);

  const loadPayments = async () => {
    if (!id || !organizationId) return;

    try {
      // Use Backend API to get payments
      const paymentsData = await invoicesApi.getPayments(id);

      if (paymentsData) {
        setPayments(paymentsData);
        
        const totalPaid = paymentsData.reduce((sum, p) => sum + Number(p.amount), 0);
        // Get invoice total from the invoice state if available
        if (invoice) {
          const remaining = Number(invoice.total_amount) - totalPaid;
          setPaymentStatus({
            paid: totalPaid,
            remaining: remaining,
            status: totalPaid === 0 ? "pending" : totalPaid >= Number(invoice.total_amount) ? "paid" : "partial",
          });
        }
      }
    } catch (error) {
      console.error("Error loading payments:", error);
    }
  };

  const loadInvoice = async () => {
    if (!id || !organizationId) return;

    setLoading(true);
    try {
      // Use Backend API to get invoice with all relations
      const invoice = await invoicesApi.getById(id);

      // Transform invoice data to match the expected format
      const invoiceData: any = {
        id: invoice.id,
        invoice_number: invoice.invoiceNumber,
        created_at: invoice.createdAt,
        status: invoice.status,
        subtotal: Number(invoice.subtotal),
        tax_amount: Number(invoice.taxAmount),
        total_amount: Number(invoice.total),
        work_order_id: invoice.workOrderId,
        loyalty_card_id: invoice.loyaltyCardId,
        loyalty_discount_amount: invoice.loyaltyDiscountAmount ? Number(invoice.loyaltyDiscountAmount) : null,
        customers: invoice.customer ? {
          name: invoice.customer.name,
          phone: invoice.customer.phone,
          email: invoice.customer.email || null,
          address: invoice.customer.address || null,
        } : null,
        organizations: invoice.organization ? {
          company_name: invoice.organization.companyName,
          phone: invoice.organization.phone || null,
          email: invoice.organization.email || null,
          address: invoice.organization.address || null,
          tax_number: invoice.organization.taxNumber || null,
          logo_url: invoice.organization.logoUrl || null,
          tax_percentage: invoice.organization.taxPercentage ? Number(invoice.organization.taxPercentage) : null,
        } : null,
        work_orders: invoice.workOrder ? {
          work_order_number: invoice.workOrder.workOrderNumber,
          items: invoice.items || [],
        } : null,
        items: invoice.items || [], // Also add items directly for easier access
      };

      setInvoice(invoiceData);
    } catch (error) {
      console.error("Error loading invoice:", error);
      toast({
        variant: "destructive",
        title: t("common.error"),
        description: t("invoice.detail.loadError"),
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-6">
          <Button onClick={() => navigate("/invoices")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t("common.back")}
          </Button>
        </main>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<
      string,
      { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
    > = {
      pending: { label: t("invoice.status.pending"), variant: "outline" },
      paid: { label: t("invoice.status.paid"), variant: "default" },
      cancelled: { label: t("invoice.status.cancelled"), variant: "destructive" },
    };

    const config = statusConfig[status] || statusConfig.pending;

    return (
      <Badge variant={config.variant} className="font-medium">
        {config.label}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Header - Hidden on print */}
        <div className="flex items-center justify-between print:hidden">
          <Button variant="ghost" size="sm" onClick={() => navigate("/invoices")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t("common.back")}
          </Button>
          <div className="flex gap-2">
            {paymentStatus.remaining > 0 && (
              <Button onClick={() => setPaymentDialogOpen(true)} variant="default">
                <Wallet className="h-4 w-4 mr-2" />
                {t("payments.receivePayment")}
              </Button>
            )}
            <Button onClick={handlePrint} variant="outline">
              <Printer className="h-4 w-4 mr-2" />
              {t("invoice.detail.print")}
            </Button>
          </div>
        </div>

        {/* Invoice Content */}
        <div ref={printRef} className="print:p-8">
          <Card>
            <CardContent className="p-6 sm:p-8 space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  {invoice.organizations.logo_url && (
                    <img
                      src={invoice.organizations.logo_url}
                      alt={invoice.organizations.company_name}
                      className="h-16 object-contain"
                    />
                  )}
                  <h1 className="text-2xl font-bold">{t("invoice.detail.title")}</h1>
                  <p className="text-sm text-muted-foreground font-mono">
                    {invoice.invoice_number}
                  </p>
                </div>
                {getStatusBadge(invoice.status)}
              </div>

              <Separator />

              {/* Company & Customer Info */}
              <div className="grid sm:grid-cols-2 gap-6">
                {/* From */}
                <div>
                  <h3 className="font-semibold mb-2">{t("invoice.detail.from")}</h3>
                  <div className="text-sm space-y-1">
                    <p className="font-medium">{invoice.organizations.company_name}</p>
                    {invoice.organizations.address && <p>{invoice.organizations.address}</p>}
                    {invoice.organizations.phone && <p>{invoice.organizations.phone}</p>}
                    {invoice.organizations.email && <p>{invoice.organizations.email}</p>}
                    {invoice.organizations.tax_number && (
                      <p>
                        {t("invoice.detail.taxNumber")}: {invoice.organizations.tax_number}
                      </p>
                    )}
                  </div>
                </div>

                {/* To */}
                <div>
                  <h3 className="font-semibold mb-2">{t("invoice.detail.to")}</h3>
                  <div className="text-sm space-y-1">
                    <p className="font-medium">
                      {invoice.customers.name || t("invoice.list.unknownCustomer")}
                    </p>
                    {invoice.customers.address && <p>{invoice.customers.address}</p>}
                    <p>{invoice.customers.phone}</p>
                    {invoice.customers.email && <p>{invoice.customers.email}</p>}
                  </div>
                </div>
              </div>

              <Separator />

              {/* Invoice Details */}
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">{t("invoice.detail.date")}</p>
                  <p className="font-medium">
                    {invoice.created_at ? (() => {
                      try {
                        const date = new Date(invoice.created_at);
                        if (!isNaN(date.getTime())) {
                          return format(date, "PPP", {
                            locale: isRTL ? ar : undefined,
                          });
                        }
                      } catch (error) {
                        console.error("Error formatting invoice date:", error);
                      }
                      return invoice.created_at;
                    })() : "-"}
                  </p>
                </div>
                {invoice.work_orders && (
                  <div>
                    <p className="text-muted-foreground">{t("invoice.detail.workOrder")}</p>
                    <p className="font-medium font-mono">{invoice.work_orders.work_order_number}</p>
                  </div>
                )}
              </div>

              <Separator />

              {/* Services Table */}
              <div>
                <h3 className="font-semibold mb-4">{t("invoice.detail.services")}</h3>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-muted">
                      <tr>
                        <th className="text-start p-3 text-sm font-medium">
                          {t("invoice.detail.description")}
                        </th>
                        <th className="text-end p-3 text-sm font-medium">
                          {t("invoice.detail.amount")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {invoice.items && invoice.items.length > 0 ? (
                        invoice.items.map((item: any, index: number) => (
                          <tr key={item.id || index}>
                            <td className="p-3">
                              <p className="font-medium">
                                {item.serviceName || item.service?.name || t("common.service")}
                              </p>
                              {item.workOrderItem?.vehicleTypePriceUsed && (
                                <p className="text-xs text-muted-foreground">
                                  {t(`workOrder.vehicleTypes.${item.workOrderItem.vehicleTypePriceUsed}`)}
                                </p>
                              )}
                            </td>
                            <td className="p-3 text-end font-medium">
                              {formatCurrency(Number(item.price) || 0)}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={2} className="p-3 text-center text-muted-foreground">
                            {t("invoice.detail.noItems") || "No items"}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <Separator />

              {/* Totals */}
              <div className="space-y-2">
                {/* Show loyalty discount if applied */}
                {invoice.loyalty_card_id && invoice.loyalty_discount_amount && invoice.loyalty_discount_amount > 0 && (
                  <div className="p-3 bg-primary/10 rounded-lg border border-primary/20 mb-3">
                    <div className="flex items-center gap-2 text-primary mb-2">
                      <Gift className="h-5 w-5" />
                      <span className="font-semibold">
                        {t("invoice.detail.loyaltyDiscount")}
                      </span>
                    </div>
                    {invoice.customer_loyalty_cards && (
                      <p className="text-sm text-muted-foreground mb-1">
                        {t("invoice.detail.cardUsed")}: {isRTL 
                          ? invoice.customer_loyalty_cards.loyalty_card_types.name_ar
                          : invoice.customer_loyalty_cards.loyalty_card_types.name}
                      </p>
                    )}
                    <div className="flex justify-between items-center">
                      <span className="text-sm">{t("invoice.detail.savingsAmount")}</span>
                      <span className="text-lg font-bold text-primary">
                        -{formatCurrency(invoice.loyalty_discount_amount)}
                      </span>
                    </div>
                  </div>
                )}
                
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t("invoice.detail.subtotal")}</span>
                  <span className="font-medium">
                    {formatCurrency(invoice.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    {t("invoice.detail.tax")} ({invoice.organizations.tax_percentage || 15}%)
                  </span>
                  <span className="font-medium">
                    {formatCurrency(invoice.tax_amount)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                  <span>{t("invoice.detail.total")}</span>
                  <span className="text-primary">
                    {formatCurrency(invoice.total_amount)}
                  </span>
                </div>
                
                {/* Payment Status - Hidden on print */}
                {payments.length > 0 && (
                  <>
                    <Separator className="print:hidden" />
                    <div className="print:hidden space-y-2">
                      <div className="flex justify-between text-green-600">
                        <span>{t("payments.totalPaid")}:</span>
                        <span className="font-bold">{formatCurrency(paymentStatus.paid)}</span>
                      </div>
                      <div className="flex justify-between text-orange-600">
                        <span>{t("payments.remaining")}:</span>
                        <span className="font-bold">{formatCurrency(paymentStatus.remaining)}</span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Payments Table - Hidden on print */}
          {payments.length > 0 && (
            <Card className="print:hidden">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-4">{t("payments.receivedPayments")}</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("payments.date")}</TableHead>
                      <TableHead>{t("payments.method")}</TableHead>
                      <TableHead>{t("payments.account")}</TableHead>
                      <TableHead className="text-right">{t("payments.amount")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment) => {
                      // Safely parse payment date
                      const paymentDate = payment.paymentDate || payment.payment_date;
                      let formattedDate = "-";
                      
                      if (paymentDate) {
                        try {
                          const date = new Date(paymentDate);
                          if (!isNaN(date.getTime())) {
                            formattedDate = format(date, "dd/MM/yyyy", {
                              locale: isRTL ? ar : undefined,
                            });
                          }
                        } catch (error) {
                          console.error("Error formatting payment date:", error);
                        }
                      }
                      
                      return (
                        <TableRow key={payment.id}>
                          <TableCell>{formattedDate}</TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {t(`payments.methods.${payment.method || payment.payment_method || "cash"}`)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {payment.account?.name || payment.accounts?.account_name || "-"}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(Number(payment.amount) || 0)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Payment Dialog */}
        {invoice && (
          <PaymentDialog
            open={paymentDialogOpen}
            onOpenChange={setPaymentDialogOpen}
            invoiceId={invoice.id}
            invoiceNumber={invoice.invoice_number}
            totalAmount={invoice.total_amount}
            paidAmount={paymentStatus.paid}
            onSuccess={() => {
              loadPayments();
              loadInvoice();
            }}
          />
        )}
      </main>

      {/* Print Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print\\:p-8, .print\\:p-8 * {
            visibility: visible;
          }
          .print\\:p-8 {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .print\\:hidden {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
