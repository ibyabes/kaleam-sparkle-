import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  stockMovementsApi,
  StockMovement,
  StockMovementType,
  StockMovementStatus,
} from "@/api/stockMovementsApi";
import { useAuthStore } from "@/stores/useAuthStore";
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
  Plus,
  Search,
  Loader2,
  ArrowRightLeft,
  Eye,
  Edit,
  Trash2,
  CheckCircle2,
  XCircle,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import { StockMovementDialog } from "@/components/inventory/StockMovementDialog";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

export default function StockMovements() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { organizationId } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: movements = [], isLoading } = useQuery({
    queryKey: ["stock-movements"],
    queryFn: () => stockMovementsApi.getAll(),
    enabled: !!organizationId,
  });

  const postMutation = useMutation({
    mutationFn: (id: string) => stockMovementsApi.post(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-movements"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-items"] });
      toast.success(t("inventory.movements.posted") || "Movement posted successfully");
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.movements.postError") || "Failed to post movement");
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => stockMovementsApi.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-movements"] });
      toast.success(t("inventory.movements.cancelled") || "Movement cancelled successfully");
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.movements.cancelError") || "Failed to cancel movement");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => stockMovementsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-movements"] });
      toast.success(t("inventory.movements.deleted") || "Movement deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.movements.deleteError") || "Failed to delete movement");
    },
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMovement, setEditingMovement] = useState<StockMovement | null>(null);

  const filteredMovements = useMemo(() => {
    if (!movements) return [];
    return movements.filter((movement) => {
      const matchesSearch =
        movement.movementNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        movement.reference?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        movement.warehouse.name.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType = typeFilter === "all" || movement.type === typeFilter;
      const matchesStatus = statusFilter === "all" || movement.status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [movements, searchQuery, typeFilter, statusFilter]);

  const handleEdit = (movement: StockMovement) => {
    setEditingMovement(movement);
    setDialogOpen(true);
  };

  const handlePost = (movement: StockMovement) => {
    if (confirm(t("inventory.movements.confirmPost") || "Post this movement? This will update stock.")) {
      postMutation.mutate(movement.id);
    }
  };

  const handleCancel = (movement: StockMovement) => {
    if (confirm(t("inventory.movements.confirmCancel") || "Cancel this movement?")) {
      cancelMutation.mutate(movement.id);
    }
  };

  const handleDelete = (movement: StockMovement) => {
    if (confirm(t("inventory.movements.confirmDelete") || `Delete ${movement.movementNumber}?`)) {
      deleteMutation.mutate(movement.id);
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingMovement(null);
  };

  const getTypeBadge = (type: StockMovementType) => {
    const typeConfig: Record<
      StockMovementType,
      { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
    > = {
      receipt: { label: t("inventory.movements.types.receipt") || "Receipt", variant: "default" },
      issue: { label: t("inventory.movements.types.issue") || "Issue", variant: "destructive" },
      transfer: { label: t("inventory.movements.types.transfer") || "Transfer", variant: "outline" },
      adjustment: { label: t("inventory.movements.types.adjustment") || "Adjustment", variant: "secondary" },
      return: { label: t("inventory.movements.types.return") || "Return", variant: "default" },
    };
    const config = typeConfig[type] || typeConfig.receipt;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getStatusBadge = (status: StockMovementStatus) => {
    const statusConfig: Record<
      StockMovementStatus,
      { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
    > = {
      draft: { label: t("inventory.movements.statuses.draft") || "Draft", variant: "secondary" },
      posted: { label: t("inventory.movements.statuses.posted") || "Posted", variant: "default" },
      cancelled: { label: t("inventory.movements.statuses.cancelled") || "Cancelled", variant: "destructive" },
    };
    const config = statusConfig[status] || statusConfig.draft;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              {t("inventory.movements.title") || "Stock Movements"}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {t("inventory.movements.description") || "Manage stock movements (receipt, issue, transfer, adjustment)"}
            </p>
          </div>
          <StockMovementDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            movement={editingMovement}
            onSuccess={handleDialogClose}
          >
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              {t("inventory.movements.create") || "Create Movement"}
            </Button>
          </StockMovementDialog>
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
              <Input
                placeholder={t("inventory.movements.search") || "Search movements..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={isRTL ? "pr-10" : "pl-10"}
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder={t("inventory.movements.type") || "Type"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.all") || "All Types"}</SelectItem>
                <SelectItem value={StockMovementType.RECEIPT}>
                  {t("inventory.movements.types.receipt") || "Receipt"}
                </SelectItem>
                <SelectItem value={StockMovementType.ISSUE}>
                  {t("inventory.movements.types.issue") || "Issue"}
                </SelectItem>
                <SelectItem value={StockMovementType.TRANSFER}>
                  {t("inventory.movements.types.transfer") || "Transfer"}
                </SelectItem>
                <SelectItem value={StockMovementType.ADJUSTMENT}>
                  {t("inventory.movements.types.adjustment") || "Adjustment"}
                </SelectItem>
                <SelectItem value={StockMovementType.RETURN}>
                  {t("inventory.movements.types.return") || "Return"}
                </SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder={t("inventory.movements.status") || "Status"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.all") || "All Statuses"}</SelectItem>
                <SelectItem value={StockMovementStatus.DRAFT}>
                  {t("inventory.movements.statuses.draft") || "Draft"}
                </SelectItem>
                <SelectItem value={StockMovementStatus.POSTED}>
                  {t("inventory.movements.statuses.posted") || "Posted"}
                </SelectItem>
                <SelectItem value={StockMovementStatus.CANCELLED}>
                  {t("inventory.movements.statuses.cancelled") || "Cancelled"}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Movements List */}
        {filteredMovements.length === 0 ? (
          <Card className="p-12">
            <div className="text-center">
              <ArrowRightLeft className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {searchQuery || typeFilter !== "all" || statusFilter !== "all"
                  ? t("inventory.movements.noResults")
                  : t("inventory.movements.empty")}
              </h3>
              <p className="text-muted-foreground mb-4">
                {t("inventory.movements.emptyDescription") || "Create your first movement to get started"}
              </p>
              <StockMovementDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSuccess={handleDialogClose}
              >
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  {t("inventory.movements.create") || "Create Movement"}
                </Button>
              </StockMovementDialog>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredMovements.map((movement) => (
              <Card key={movement.id} className="p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <ArrowRightLeft className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold text-lg">{movement.movementNumber}</h3>
                      {getTypeBadge(movement.type)}
                      {getStatusBadge(movement.status)}
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-muted-foreground">
                      <div>
                        <p className="text-xs mb-1">{t("inventory.movements.warehouse") || "Warehouse"}</p>
                        <p className="font-medium text-foreground">{movement.warehouse.name}</p>
                      </div>
                      {movement.toWarehouse && (
                        <div>
                          <p className="text-xs mb-1">{t("inventory.movements.toWarehouse") || "To Warehouse"}</p>
                          <p className="font-medium text-foreground">{movement.toWarehouse.name}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-xs mb-1">{t("inventory.movements.movementDate") || "Date"}</p>
                        <p className="font-medium text-foreground">
                          {format(new Date(movement.movementDate), "PPp", {
                            locale: isRTL ? ar : undefined,
                          })}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs mb-1">{t("inventory.movements.items") || "Items"}</p>
                        <p className="font-medium text-foreground">{movement.items?.length || 0}</p>
                      </div>
                    </div>
                    {movement.reference && (
                      <p className="text-sm text-muted-foreground mt-2">
                        {t("inventory.movements.reference") || "Reference"}: {movement.reference}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => navigate(`/inventory/movements/${movement.id}`)}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    {t("common.view") || "View"}
                  </Button>
                  {movement.status === StockMovementStatus.DRAFT && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(movement)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handlePost(movement)}
                        disabled={postMutation.isPending}
                      >
                        {postMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancel(movement)}
                        disabled={cancelMutation.isPending}
                      >
                        {cancelMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                      </Button>
                    </>
                  )}
                  {movement.status === StockMovementStatus.DRAFT && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(movement)}
                      disabled={deleteMutation.isPending}
                    >
                      {deleteMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

