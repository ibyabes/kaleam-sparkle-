import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useWorkOrder, useChangeWorkOrderStatus, useUpdateWorkOrder, useAddServiceToWorkOrder, useWorkOrderHistory } from "@/hooks/useWorkOrders";
import { useCurrency } from "@/hooks/useCurrency";
import { useServices } from "@/hooks/useServices";
import { useAuthStore } from "@/stores/useAuthStore";
import { useOrganizationStore } from "@/stores/useOrganizationStore";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { WorkOrderTimer } from "@/components/WorkOrderTimer";
import { InvoiceActionButton } from "@/components/InvoiceActionButton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowLeft,
  Play,
  Pause,
  Check,
  History,
  User,
  Phone,
  Car,
  Wrench,
  Plus,
  Mail,
  Calendar,
  Save,
} from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { WorkOrder, WorkOrderStatus, WorkOrderHistory } from "@/types";
import { toast } from "sonner";

function WorkOrderDetailContent() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { formatCurrency } = useCurrency();
  const isRTL = i18n.language === "ar";
  const { organizationId, user } = useAuthStore();
  const { fetchOrganization } = useOrganizationStore();

  // Ensure organizationId is loaded
  useEffect(() => {
    if (!organizationId && user?.organizationId) {
      fetchOrganization().catch((error) => {
        console.error('Failed to fetch organization:', error);
      });
    }
  }, [organizationId, user?.organizationId, fetchOrganization]);

  const { data: workOrderData, isLoading: loading, error } = useWorkOrder(id || null);
  const { data: historyData = [] } = useWorkOrderHistory(id || null);
  const { data: servicesData = [] } = useServices(organizationId);
  const changeStatusMutation = useChangeWorkOrderStatus();
  const updateWorkOrderMutation = useUpdateWorkOrder();
  const addServiceMutation = useAddServiceToWorkOrder();

  // Defensive checks
  const workOrder: WorkOrder | null = workOrderData || null;
  const history: WorkOrderHistory[] = Array.isArray(historyData) ? historyData : [];
  const services = Array.isArray(servicesData) ? servicesData : [];

  const [notes, setNotes] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [addingService, setAddingService] = useState(false);
  const [showAddServiceDialog, setShowAddServiceDialog] = useState(false);
  const [updatingNotes, setUpdatingNotes] = useState(false);

  // Update notes when work order loads
  useEffect(() => {
    if (workOrder) {
      setNotes(workOrder.notes || "");
    }
  }, [workOrder]);

  const handleStatusUpdate = async (newStatus: WorkOrderStatus) => {
    if (!workOrder || !id) return;

    try {
      await changeStatusMutation.mutateAsync({ id, status: newStatus });
      toast.success(t("workOrder.detail.statusUpdated") || "Status updated successfully");
    } catch (error: any) {
      console.error("Error updating status:", error);
      toast.error(
        error?.response?.data?.message || error?.message || t("workOrder.detail.statusUpdateError") || "Failed to update status"
      );
    }
  };

  const handleNotesUpdate = async () => {
    if (!workOrder || !id) return;

    setUpdatingNotes(true);
    try {
      await updateWorkOrderMutation.mutateAsync({
        id,
        data: { notes },
      });
      toast.success(t("workOrder.detail.notesUpdated") || "Notes updated successfully");
    } catch (error: any) {
      console.error("Error updating notes:", error);
      toast.error(
        error?.response?.data?.message || error?.message || t("workOrder.detail.notesUpdateError") || "Failed to update notes"
      );
    } finally {
      setUpdatingNotes(false);
    }
  };

  const handleAddService = async () => {
    if (!selectedServiceId || !workOrder || !id) return;

    setAddingService(true);
    try {
      // Get vehicle type from work order
      const vehicleType = workOrder.vehicle?.vehicleType || 'sedan';
      
      await addServiceMutation.mutateAsync({
        id,
        data: {
          serviceId: selectedServiceId,
          vehicleType: vehicleType as 'sedan' | 'suv' | 'truck' | 'motorcycle',
        },
      });

      toast.success(t("workOrder.detail.serviceAdded") || "Service added successfully");
      setShowAddServiceDialog(false);
      setSelectedServiceId("");
    } catch (error: any) {
      console.error("Error adding service:", error);
      toast.error(
        error?.response?.data?.message || error?.message || t("workOrder.detail.serviceAddError") || "Failed to add service"
      );
    } finally {
      setAddingService(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<
      string,
      { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
    > = {
      pending: { label: t("workOrder.status.waiting"), variant: "secondary" },
      in_progress: { label: t("workOrder.status.inProgress"), variant: "default" },
      completed: { label: t("workOrder.status.completed"), variant: "outline" },
      cancelled: { label: t("workOrder.status.cancelled"), variant: "destructive" },
    };

    const config = statusConfig[status] || statusConfig.pending;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-5 w-5" />;
      case "in_progress":
        return <Loader2 className="h-5 w-5 animate-spin" />;
      case "completed":
        return <CheckCircle2 className="h-5 w-5" />;
      case "cancelled":
        return <XCircle className="h-5 w-5" />;
      default:
        return <Clock className="h-5 w-5" />;
    }
  };

  const getServiceName = (service: any) => {
    if (!service) return t("common.unknown") || "Unknown";
    return (isRTL && service.nameAr) ? service.nameAr : service.name;
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-muted animate-pulse rounded" />
            <div className="h-8 w-48 bg-muted animate-pulse rounded" />
          </div>
          <Card>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="h-6 w-32 bg-muted animate-pulse rounded" />
                <div className="h-4 w-full bg-muted animate-pulse rounded" />
                <div className="h-4 w-3/4 bg-muted animate-pulse rounded" />
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-6">
          <Button onClick={() => navigate("/work-orders")} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t("common.back")}
          </Button>
          <Card className="p-12">
            <div className="text-center">
              <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">{t("common.error")}</h3>
              <p className="text-muted-foreground mb-4">
                {error instanceof Error ? error.message : t("workOrder.detail.loadError") || "Failed to load work order"}
              </p>
              <Button onClick={() => window.location.reload()}>
                {t("common.retry") || "Retry"}
              </Button>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  // No organization
  if (!organizationId) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-6">
          <Button onClick={() => navigate("/work-orders")} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t("common.back")}
          </Button>
          <Card className="p-12">
            <div className="text-center">
              <XCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {t("workOrder.detail.noOrganization") || "No Organization"}
              </h3>
              <p className="text-muted-foreground">
                {t("workOrder.detail.noOrganizationDescription") || "You are not associated with an organization."}
              </p>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  // No work order found
  if (!workOrder) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-6">
          <Button onClick={() => navigate("/work-orders")} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t("common.back")}
          </Button>
          <Card className="p-12">
            <div className="text-center">
              <XCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {t("workOrder.detail.notFound") || "Work Order Not Found"}
              </h3>
              <p className="text-muted-foreground mb-4">
                {t("workOrder.detail.notFoundDescription") || "The work order you're looking for doesn't exist."}
              </p>
              <Button onClick={() => navigate("/work-orders")}>
                {t("workOrder.list.backToList") || "Back to List"}
              </Button>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-4 md:py-6 space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate("/work-orders")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t("common.back")}
            </Button>
            <div>
              <h1 className="text-xl font-bold">{t("workOrder.detail.title") || "Work Order Details"}</h1>
              <div className="flex items-center gap-2 mt-1">
                {workOrder.workOrderNumber && (
                  <p className="text-sm font-mono font-semibold text-primary">
                    {workOrder.workOrderNumber}
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {getStatusIcon(workOrder.status)}
            {getStatusBadge(workOrder.status)}
          </div>
        </div>

        {/* Status & Actions */}
        <Card className="border-l-4" style={{ borderLeftColor: 'hsl(var(--primary))' }}>
          <CardContent className="pt-6">
            {/* Timer for in_progress orders - matches original design */}
            {workOrder && workOrder.status === WorkOrderStatus.IN_PROGRESS && (
              <div className="mb-6">
                <WorkOrderTimer 
                  workOrder={{
                    status: workOrder.status,
                    createdAt: workOrder.createdAt,
                    created_at: workOrder.createdAt,
                    startedAt: workOrder.startedAt,
                    started_at: workOrder.startedAt,
                    items: workOrder.items || [],
                  }} 
                />
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-semibold text-lg">{t("workOrder.detail.orderActions") || "Order Actions"}</h3>
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  {format(new Date(workOrder.createdAt), "PPp", {
                    locale: isRTL ? ar : undefined,
                  })}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {workOrder.status === WorkOrderStatus.PENDING && (
                  <Button 
                    size="sm" 
                    onClick={() => handleStatusUpdate(WorkOrderStatus.IN_PROGRESS)} 
                    disabled={changeStatusMutation.isPending}
                  >
                    {changeStatusMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4 mr-2" />
                    )}
                    {t("workOrder.detail.startWork") || "Start Work"}
                  </Button>
                )}
                {workOrder.status === WorkOrderStatus.IN_PROGRESS && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStatusUpdate(WorkOrderStatus.PENDING)}
                      disabled={changeStatusMutation.isPending}
                    >
                      <Pause className="h-4 w-4 mr-2" />
                      {t("workOrder.detail.pause") || "Pause"}
                    </Button>
                    <Button 
                      size="sm" 
                      onClick={() => handleStatusUpdate(WorkOrderStatus.COMPLETED)} 
                      disabled={changeStatusMutation.isPending}
                    >
                      {changeStatusMutation.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4 mr-2" />
                      )}
                      {t("workOrder.detail.complete") || "Complete"}
                    </Button>
                  </>
                )}
                {workOrder.status !== WorkOrderStatus.COMPLETED && workOrder.status !== WorkOrderStatus.CANCELLED && (
                  <Dialog open={showAddServiceDialog} onOpenChange={setShowAddServiceDialog}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="secondary">
                        <Plus className="h-4 w-4 mr-2" />
                        {t("workOrder.detail.addService") || "Add Service"}
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>{t("workOrder.detail.addAdditionalService") || "Add Additional Service"}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 pt-4">
                        <Select value={selectedServiceId} onValueChange={setSelectedServiceId}>
                          <SelectTrigger>
                            <SelectValue placeholder={t("workOrder.detail.selectService") || "Select Service"} />
                          </SelectTrigger>
                          <SelectContent>
                            {services.map((service) => (
                              <SelectItem key={service.id} value={service.id}>
                                {getServiceName(service)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" onClick={() => setShowAddServiceDialog(false)}>
                            {t("common.cancel")}
                          </Button>
                          <Button onClick={handleAddService} disabled={!selectedServiceId || addingService}>
                            {addingService ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                            {t("common.create")}
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
                {workOrder.status === WorkOrderStatus.COMPLETED && (
                  <InvoiceActionButton
                    workOrderId={workOrder.id}
                    workOrderStatus={workOrder.status}
                    size="sm"
                  />
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Info Grid */}
        <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Customer Info */}
          <Card className="overflow-hidden">
            <CardHeader className="pb-3 bg-muted/30">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                {t("workOrder.detail.customerInfo") || "Customer Information"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-4">
              <div className="flex items-start gap-2">
                <User className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-muted-foreground">{t("common.name") || "Name"}</p>
                  <p className="font-medium text-sm truncate">
                    {workOrder.customer?.fullName || t("workOrder.list.unknownCustomer") || "Unknown Customer"}
                  </p>
                </div>
              </div>
              {workOrder.customer?.phone && (
                <div className="flex items-start gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">{t("common.phone") || "Phone"}</p>
                    <p className="font-medium text-sm">{workOrder.customer.phone}</p>
                  </div>
                </div>
              )}
              {workOrder.customer?.email && (
                <div className="flex items-start gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">{t("common.email") || "Email"}</p>
                    <p className="font-medium text-sm truncate">{workOrder.customer.email}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Service Info */}
          <Card className="overflow-hidden">
            <CardHeader className="pb-3 bg-muted/30">
              <CardTitle className="text-base flex items-center gap-2">
                <Wrench className="h-4 w-4 text-primary" />
                {t("workOrder.detail.serviceInfo") || "Service Information"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              {workOrder.items && Array.isArray(workOrder.items) && workOrder.items.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2">
                    {t("workOrder.services") || "Services"}
                  </p>
                  <div className="space-y-2">
                    {workOrder.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-2 bg-muted/50 rounded-md">
                        <span className="text-sm font-medium">
                          {getServiceName(item.service) || item.serviceName || t("common.unknown")}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatCurrency(item.price || 0)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {workOrder.items && Array.isArray(workOrder.items) && workOrder.items.length > 0 && workOrder.items[0]?.service?.estimatedMinutes && (
                <div className="flex items-start gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">{t("workOrder.estimatedTime") || "Estimated Time"}</p>
                    <p className="font-medium text-sm">
                      {workOrder.items[0].service.estimatedMinutes} {t("common.minutes")}
                    </p>
                  </div>
                </div>
              )}
              {workOrder.technician && (
                <div className="flex items-start gap-2">
                  <User className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">{t("workOrder.list.technician") || "Technician"}</p>
                    <p className="font-medium text-sm">
                      {workOrder.technician.fullName || t("common.notAssigned") || "Not Assigned"}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Vehicle Info */}
          {workOrder.vehicle && (
            <Card className="overflow-hidden sm:col-span-2 lg:col-span-1">
              <CardHeader className="pb-3 bg-muted/30">
                <CardTitle className="text-base flex items-center gap-2">
                  <Car className="h-4 w-4 text-primary" />
                  {t("workOrder.detail.vehicleInfo") || "Vehicle Information"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 pt-4">
                <div className="flex gap-3">
                  {workOrder.vehicle.photoUrl && (
                    <img
                      src={workOrder.vehicle.photoUrl}
                      alt={workOrder.vehicle.plateNumber || t("workOrder.list.vehicle")}
                      className="w-16 h-16 object-cover rounded-md border"
                    />
                  )}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-start gap-2">
                      <Car className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground">{t("workOrder.plateNumber") || "Plate Number"}</p>
                        <p className="font-medium text-sm">
                          {workOrder.vehicle.plateNumber || t("common.notSpecified") || "Not Specified"}
                        </p>
                      </div>
                    </div>
                    {workOrder.vehicle.vehicleType && (
                      <div className="flex items-start gap-2">
                        <Car className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-muted-foreground">
                            {t("workOrder.selectVehicleType") || "Vehicle Type"}
                          </p>
                          <p className="font-medium text-sm">
                            {t(`workOrder.vehicleTypes.${workOrder.vehicle.vehicleType}`) || workOrder.vehicle.vehicleType}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Work Order Photo */}
          {workOrder.photoUrl && (
            <Card className="overflow-hidden sm:col-span-2 lg:col-span-1">
              <CardHeader className="pb-3 bg-muted/30">
                <CardTitle className="text-base flex items-center gap-2">
                  <Car className="h-4 w-4 text-primary" />
                  {t("workOrder.detail.photo") || "Work Order Photo"}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <img
                  src={workOrder.photoUrl}
                  alt={workOrder.workOrderNumber || t("workOrder.detail.photo")}
                  className="w-full h-48 object-cover rounded-lg border"
                />
              </CardContent>
            </Card>
          )}
        </div>

        {/* Notes - Always visible and editable */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("workOrder.notes") || "Notes"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("workOrder.addNotes") || "Add notes..."}
              rows={3}
              className={isRTL ? "text-right" : ""}
            />
            <Button 
              size="sm" 
              onClick={handleNotesUpdate} 
              disabled={updatingNotes || notes === (workOrder.notes || "")}
            >
              {updatingNotes ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              {t("common.save")}
            </Button>
          </CardContent>
        </Card>

        {/* History */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <History className="h-4 w-4 text-primary" />
              {t("workOrder.detail.history") || "History"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <p className="text-muted-foreground text-center py-4 text-sm">
                {t("workOrder.detail.noHistory") || "No history available"}
              </p>
            ) : (
              <div className="space-y-2">
                {history.map((entry) => (
                  <div key={entry.id} className="border-l-2 border-primary pl-3 py-2 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">
                          {t(`workOrder.detail.field.${entry.fieldChanged}`) || entry.fieldChanged}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {entry.oldValue && (
                            <>
                              {t("workOrder.detail.from") || "From"}: {entry.oldValue}
                              {" → "}
                            </>
                          )}
                          {entry.newValue && (
                            <>
                              {t("workOrder.detail.to") || "To"}: {entry.newValue}
                            </>
                          )}
                        </p>
                        {entry.changedByUser && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {t("workOrder.detail.by") || "By"}: {entry.changedByUser.fullName}
                          </p>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {format(new Date(entry.createdAt), "PPp", {
                          locale: isRTL ? ar : undefined,
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function WorkOrderDetail() {
  return (
    <ErrorBoundary>
      <WorkOrderDetailContent />
    </ErrorBoundary>
  );
}
