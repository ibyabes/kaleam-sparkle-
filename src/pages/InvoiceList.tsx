import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useInvoices } from "@/hooks/useInvoices";
import { useCurrency } from "@/hooks/useCurrency";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Filter,
  FileText,
  Eye,
  Loader2,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { Invoice, InvoiceStatus } from "@/types";

export default function InvoiceList() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { currency } = useCurrency();

  const { data: invoices = [], isLoading: loading } = useInvoices();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "paid":
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-500" />;
      default:
        return <FileText className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const customerName = invoice.customer?.fullName || '';
      const customerPhone = invoice.customer?.phone || '';
      const invoiceNumber = invoice.invoiceNumber || '';

      const matchesSearch =
        invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customerPhone.includes(searchQuery);

      const matchesStatus = statusFilter === "all" || invoice.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [invoices, searchQuery, statusFilter]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">{t("invoice.list.title")}</h1>
            <p className="text-muted-foreground">{t("invoice.list.subtitle")}</p>
          </div>
        </div>

        {/* Search and Filters */}
        <Card className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className={`absolute ${
                  isRTL ? "right-3" : "left-3"
                } top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`}
              />
              <Input
                placeholder={t("invoice.list.searchPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={isRTL ? "pr-10" : "pl-10"}
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("invoice.list.allStatus")}</SelectItem>
                <SelectItem value="pending">{t("invoice.status.pending")}</SelectItem>
                <SelectItem value="paid">{t("invoice.status.paid")}</SelectItem>
                <SelectItem value="cancelled">{t("invoice.status.cancelled")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Invoices List */}
        {filteredInvoices.length === 0 ? (
          <Card className="p-12">
            <div className="text-center">
              <div className="p-4 rounded-full bg-muted inline-flex mb-4">
                <FileText className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">
                {searchQuery || statusFilter !== "all"
                  ? t("invoice.list.noResults")
                  : t("invoice.list.empty")}
              </h3>
              <p className="text-muted-foreground">{t("invoice.list.emptyDescription")}</p>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredInvoices.map((invoice) => (
              <Card key={invoice.id} className="p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-3">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(invoice.status)}
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold">
                              {invoice.customer?.fullName || t("invoice.list.unknownCustomer")}
                            </h3>
                            <span className="text-xs font-mono bg-primary/10 text-primary px-2 py-0.5 rounded">
                              {invoice.invoiceNumber}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">{invoice.customer?.phone || ''}</p>
                        </div>
                      </div>
                      {getStatusBadge(invoice.status)}
                    </div>

                    {/* Details */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                      <div>
                        <p className="text-muted-foreground text-xs mb-1">
                          {t("invoice.list.date")}
                        </p>
                        <p className="font-medium">
                          {format(new Date(invoice.createdAt), "dd/MM/yyyy", {
                            locale: isRTL ? ar : undefined,
                          })}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs mb-1">
                          {t("invoice.list.subtotal")}
                        </p>
                        <p className="font-medium">
                          {Number(invoice.subtotal).toFixed(2)} {currency.symbol}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs mb-1">{t("invoice.list.tax")}</p>
                        <p className="font-medium">
                          {Number(invoice.taxAmount).toFixed(2)} {currency.symbol}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs mb-1">
                          {t("invoice.list.total")}
                        </p>
                        <p className="font-semibold text-primary">
                          {Number(invoice.total).toFixed(2)} {currency.symbol}
                        </p>
                      </div>
                      {(invoice.status === InvoiceStatus.PENDING || invoice.status === InvoiceStatus.PARTIAL) && (
                        <div>
                          <p className="text-muted-foreground text-xs mb-1">
                            {t("invoice.list.remaining")}
                          </p>
                          <p className="font-medium text-orange-500">
                            {Number(invoice.dueAmount || invoice.total - invoice.paidAmount).toFixed(2)} {currency.symbol}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/invoices/${invoice.id}`)}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    {t("invoice.list.view")}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
