import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { FileText, Eye, Loader2 } from "lucide-react";
import { workOrdersApi } from "@/api/workOrdersApi";
import { invoicesApi } from "@/api/invoicesApi";

interface InvoiceActionButtonProps {
  workOrderId: string;
  workOrderStatus: string;
  onInvoiceCreated?: (invoiceId: string) => void;
  size?: "sm" | "default" | "lg";
  variant?: "default" | "outline" | "secondary";
}

export function InvoiceActionButton({
  workOrderId,
  workOrderStatus,
  onInvoiceCreated,
  size = "default",
  variant = "default",
}: InvoiceActionButtonProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { organizationId } = useAuthStore();
  const { t } = useTranslation();
  
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    checkExistingInvoice();
  }, [workOrderId]);

  const checkExistingInvoice = async () => {
    try {
      // Get all invoices and filter by workOrderId
      const invoices = await invoicesApi.getAll();
      const existingInvoice = invoices.find((inv) => inv.workOrderId === workOrderId);
      setInvoiceId(existingInvoice?.id || null);
    } catch (error) {
      console.error("Error checking invoice:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInvoice = async () => {
    if (!user || !organizationId) {
      toast({
        title: t("common.error"),
        description: "Organization not found. Please ensure you are logged in.",
        variant: "destructive",
      });
      return;
    }

    setCreating(true);
    try {
      // Use Backend API to create invoice - it handles everything:
      // - Validates work order is completed
      // - Generates invoice number
      // - Calculates totals from work order items
      // - Creates invoice items
      // - Creates accounting entries
      const invoice = await invoicesApi.create({
        workOrderId: workOrderId,
      });

      toast({
        title: t("common.success"),
        description: t("invoice.invoiceCreated"),
      });

      setInvoiceId(invoice.id);
      if (onInvoiceCreated) {
        onInvoiceCreated(invoice.id);
      }
      navigate(`/invoices/${invoice.id}`);
    } catch (error: any) {
      console.error("Error creating invoice:", error);
      toast({
        title: t("common.error"),
        description: error.message || t("invoice.createError"),
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleViewInvoice = () => {
    if (invoiceId) {
      navigate(`/invoices/${invoiceId}`);
    }
  };

  // Don't show button if work order is not completed
  if (workOrderStatus !== "completed") {
    return null;
  }

  if (loading) {
    return (
      <Button variant={variant} size={size} disabled>
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        {t("common.loading")}
      </Button>
    );
  }

  if (invoiceId) {
    return (
      <Button variant={variant} size={size} onClick={handleViewInvoice}>
        <Eye className="h-4 w-4 mr-2" />
        {t("invoice.viewInvoice")}
      </Button>
    );
  }

  return (
    <Button variant={variant} size={size} onClick={handleCreateInvoice} disabled={creating}>
      {creating ? (
        <>
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          {t("invoice.creatingInvoice")}
        </>
      ) : (
        <>
          <FileText className="h-4 w-4 mr-2" />
          {t("invoice.createInvoice")}
        </>
      )}
    </Button>
  );
}
