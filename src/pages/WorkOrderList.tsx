import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useWorkOrders, useChangeWorkOrderStatus } from "@/hooks/useWorkOrders";
import { useUsers } from "@/hooks/useUsers";
import { useAuthStore } from "@/stores/useAuthStore";
import { useOrganizationStore } from "@/stores/useOrganizationStore";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { WorkOrderTimer } from "@/components/WorkOrderTimer";
import { InvoiceActionButton } from "@/components/InvoiceActionButton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { WorkOrder, WorkOrderStatus, UserRole } from "@/types";
import { toast } from "sonner";

function WorkOrderListContent() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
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

  const { data: workOrdersData, isLoading: loading, error } = useWorkOrders();
  const { data: usersData = [] } = useUsers();
  const changeStatusMutation = useChangeWorkOrderStatus();

  // Defensive checks
  const workOrders: WorkOrder[] = Array.isArray(workOrdersData) ? workOrdersData : [];
  const users = Array.isArray(usersData) ? usersData : [];

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showCompleted, setShowCompleted] = useState(false);

  // Build technician map (id -> fullName)
  const technicianMap = useMemo(() => {
    const techMap: Record<string, string> = {};
    users.forEach((user) => {
      if (user.role === UserRole.TECHNICIAN) {
        techMap[user.id] = user.fullName;
      }
    });
    return techMap;
  }, [users]);

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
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
        return <Clock className="h-4 w-4" />;
      case "in_progress":
        return <Loader2 className="h-4 w-4 animate-spin" />;
      case "completed":
        return <CheckCircle2 className="h-4 w-4" />;
      case "cancelled":
        return <XCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const handleStatusUpdate = async (orderId: string, newStatus: WorkOrderStatus) => {
    try {
      await changeStatusMutation.mutateAsync({ id: orderId, status: newStatus });
      toast.success(t("workOrder.list.statusUpdated"));
    } catch (error: any) {
      console.error("Error updating status:", error);
      toast.error(
        error?.response?.data?.message || error?.message || t("workOrder.list.statusUpdateError")
      );
    }
  };

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-6">
          <Card className="p-12">
            <div className="text-center">
              <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">{t("common.error")}</h3>
              <p className="text-muted-foreground mb-4">
                {error instanceof Error ? error.message : t("workOrder.list.loadError")}
              </p>
              <Button onClick={() => window.location.reload()}>
                {t("common.retry")}
              </Button>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  // Show message if no organization
  if (!organizationId) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-6">
          <Card className="p-12">
            <div className="text-center">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {t("workOrder.list.noOrganization")}
              </h3>
              <p className="text-muted-foreground">
                {t("workOrder.list.noOrganizationDescription")}
              </p>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  const filteredWorkOrders = useMemo(() => {
    if (!Array.isArray(workOrders)) return [];
    return workOrders.filter((order) => {
      const customerName = order.customer?.fullName || '';
      const customerPhone = order.customer?.phone || '';
      const vehiclePlate = order.vehicle?.plateNumber || '';

      const matchesSearch =
        customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customerPhone.includes(searchQuery) ||
        vehiclePlate.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.workOrderNumber?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === "all" || order.status === statusFilter;
      
      // Hide completed and cancelled orders by default
      const shouldShow = showCompleted || (order.status !== WorkOrderStatus.COMPLETED && order.status !== WorkOrderStatus.CANCELLED);

      return matchesSearch && matchesStatus && shouldShow;
    });
  }, [workOrders, searchQuery, statusFilter, showCompleted]);

  // Loading skeleton
  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-6 space-y-6">
          <Card className="p-4">
            <div className="h-10 w-full bg-muted animate-pulse rounded" />
          </Card>
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-4">
                <div className="space-y-3">
                  <div className="h-6 w-48 bg-muted animate-pulse rounded" />
                  <div className="h-4 w-full bg-muted animate-pulse rounded" />
                  <div className="h-4 w-3/4 bg-muted animate-pulse rounded" />
                </div>
              </Card>
            ))}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Search and Filter */}
        <Card className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
              <Input
                placeholder={t("workOrder.list.searchPlaceholder")}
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
                <SelectItem value="all">{t("workOrder.list.allStatus")}</SelectItem>
                <SelectItem value="waiting">{t("workOrder.status.waiting")}</SelectItem>
                <SelectItem value="in_progress">{t("workOrder.status.inProgress")}</SelectItem>
                <SelectItem value="completed">{t("workOrder.status.completed")}</SelectItem>
                <SelectItem value="cancelled">{t("workOrder.status.cancelled")}</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              variant={showCompleted ? "default" : "outline"}
              size="default"
              onClick={() => setShowCompleted(!showCompleted)}
              className="gap-2"
            >
              {showCompleted ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              <span className="hidden sm:inline">
                {showCompleted ? t("workOrder.list.hideCompleted") : t("workOrder.list.showCompleted")}
              </span>
            </Button>
            <Button onClick={() => navigate("/work-orders/create")}>
              <Plus className="h-4 w-4 mr-2" />
              {t("workOrder.list.create")}
            </Button>
          </div>
        </Card>

        {/* Work Orders List */}
        {filteredWorkOrders.length === 0 ? (
          <Card className="p-12">
            <div className="text-center">
              <div className="p-4 rounded-full bg-muted inline-flex mb-4">
                <Clock className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">
                {searchQuery || statusFilter !== "all"
                  ? t("workOrder.list.noResults")
                  : t("workOrder.list.empty")}
              </h3>
              <p className="text-muted-foreground mb-4">
                {t("workOrder.list.emptyDescription")}
              </p>
              <Button onClick={() => navigate("/work-orders/create")}>
                <Plus className="h-4 w-4 mr-2" />
                {t("workOrder.list.create")}
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4">
            {Array.isArray(filteredWorkOrders) ? filteredWorkOrders.map((order) => (
              <Card key={order.id} className="p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-4">
                  {/* Work Order Photo or Vehicle Photo */}
                  {(order.photoUrl || order.vehicle?.photoUrl) && (
                    <div className="flex-shrink-0">
                      <img
                        src={order.photoUrl || order.vehicle?.photoUrl}
                        alt={order.vehicle?.plateNumber || order.workOrderNumber || t("workOrder.list.vehicle")}
                        className="w-24 h-24 object-cover rounded-lg border"
                      />
                    </div>
                  )}

                  <div className="flex-1 space-y-3">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(order.status)}
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold">
                              {order.customer?.fullName || t("workOrder.list.unknownCustomer")}
                            </h3>
                            {order.workOrderNumber && (
                              <span className="text-xs font-mono bg-primary/10 text-primary px-2 py-0.5 rounded">
                                {order.workOrderNumber}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {order.customer?.phone || ''}
                          </p>
                        </div>
                      </div>
                      {getStatusBadge(order.status)}
                    </div>

                    {/* Service Info */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                      {order.items && Array.isArray(order.items) && order.items.length > 0 && (
                        <div>
                          <p className="text-muted-foreground text-xs mb-1">
                            {t("workOrder.list.service")}
                          </p>
                          <p className="font-medium">
                            {Array.isArray(order.items) 
                              ? order.items.map(item => item?.serviceName || '').filter(Boolean).join(', ') || t("common.notSpecified")
                              : t("common.notSpecified")}
                          </p>
                        </div>
                      )}
                      {order.vehicle && (
                        <div>
                          <p className="text-muted-foreground text-xs mb-1">
                            {t("workOrder.list.vehicle")}
                          </p>
                          <p className="font-medium">
                            {order.vehicle.plateNumber || t("common.notSpecified")}
                          </p>
                        </div>
                      )}
                      {order.technicianId && (
                        <div>
                          <p className="text-muted-foreground text-xs mb-1">
                            {t("workOrder.list.technician")}
                          </p>
                          <p className="font-medium">
                            {technicianMap[order.technicianId] || order.technician?.fullName || t("common.notAssigned")}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Date */}
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>
                        {t("workOrder.list.created")}:{" "}
                        {format(new Date(order.createdAt), "PPp", {
                          locale: isRTL ? ar : undefined,
                        })}
                      </span>
                    </div>

                    {/* Timer for in_progress orders */}
                    {order.status === WorkOrderStatus.IN_PROGRESS && order && Array.isArray(order.items) && order.items.length > 0 && (
                      <WorkOrderTimer 
                        workOrder={{
                          status: order.status,
                          createdAt: order.createdAt,
                          created_at: order.createdAt,
                          items: order.items,
                        }} 
                        compact 
                      />
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-2">
                      {order.status === WorkOrderStatus.COMPLETED && (
                        <InvoiceActionButton
                          workOrderId={order.id}
                          workOrderStatus={order.status}
                          size="sm"
                          variant="outline"
                        />
                      )}
                      {order.status === WorkOrderStatus.PENDING && (
                        <Button
                          size="sm"
                          onClick={() => handleStatusUpdate(order.id, WorkOrderStatus.IN_PROGRESS)}
                          disabled={changeStatusMutation.isPending}
                        >
                          {changeStatusMutation.isPending ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : null}
                          {t("workOrder.list.startWork")}
                        </Button>
                      )}
                      {order.status === WorkOrderStatus.IN_PROGRESS && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStatusUpdate(order.id, WorkOrderStatus.PENDING)}
                            disabled={changeStatusMutation.isPending}
                          >
                            {changeStatusMutation.isPending ? (
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : null}
                            {t("workOrder.list.pause")}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleStatusUpdate(order.id, WorkOrderStatus.COMPLETED)}
                            disabled={changeStatusMutation.isPending}
                          >
                            {changeStatusMutation.isPending ? (
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : null}
                            {t("workOrder.list.complete")}
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/work-orders/${order.id}`)}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        {t("workOrder.list.view")}
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            )) : null}
          </div>
        )}
      </main>
    </div>
  );
}

export default function WorkOrderList() {
  return (
    <ErrorBoundary>
      <WorkOrderListContent />
    </ErrorBoundary>
  );
}
