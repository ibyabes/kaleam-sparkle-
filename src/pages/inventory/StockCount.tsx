import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  stockCountsApi,
  StockCount,
  StockCountStatus,
} from "@/api/stockCountsApi";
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
  ClipboardCheck,
  Eye,
  Edit,
  Trash2,
  CheckCircle2,
  XCircle,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import { StockCountDialog } from "@/components/inventory/StockCountDialog";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

export default function StockCount() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { organizationId } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: counts = [], isLoading } = useQuery({
    queryKey: ["stock-counts"],
    queryFn: () => stockCountsApi.getAll(),
    enabled: !!organizationId,
  });

  const completeMutation = useMutation({
    mutationFn: (id: string) => stockCountsApi.complete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-counts"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-items"] });
      toast.success(t("inventory.counts.completed") || "Count completed successfully");
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.counts.completeError") || "Failed to complete count");
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => stockCountsApi.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-counts"] });
      toast.success(t("inventory.counts.cancelled") || "Count cancelled successfully");
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.counts.cancelError") || "Failed to cancel count");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => stockCountsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-counts"] });
      toast.success(t("inventory.counts.deleted") || "Count deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.counts.deleteError") || "Failed to delete count");
    },
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCount, setEditingCount] = useState<StockCount | null>(null);

  const filteredCounts = useMemo(() => {
    if (!counts) return [];
    return counts.filter((count) => {
      const matchesSearch =
        count.countNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        count.warehouse.name.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === "all" || count.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [counts, searchQuery, statusFilter]);

  const handleEdit = (count: StockCount) => {
    setEditingCount(count);
    setDialogOpen(true);
  };

  const handleComplete = (count: StockCount) => {
    if (confirm(t("inventory.counts.confirmComplete") || "Complete this count? This will create adjustments.")) {
      completeMutation.mutate(count.id);
    }
  };

  const handleCancel = (count: StockCount) => {
    if (confirm(t("inventory.counts.confirmCancel") || "Cancel this count?")) {
      cancelMutation.mutate(count.id);
    }
  };

  const handleDelete = (count: StockCount) => {
    if (confirm(t("inventory.counts.confirmDelete") || `Delete ${count.countNumber}?`)) {
      deleteMutation.mutate(count.id);
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingCount(null);
  };

  const getStatusBadge = (status: StockCountStatus) => {
    const statusConfig: Record<
      StockCountStatus,
      { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
    > = {
      draft: { label: t("inventory.counts.statuses.draft") || "Draft", variant: "secondary" },
      in_progress: { label: t("inventory.counts.statuses.in_progress") || "In Progress", variant: "default" },
      completed: { label: t("inventory.counts.statuses.completed") || "Completed", variant: "default" },
      cancelled: { label: t("inventory.counts.statuses.cancelled") || "Cancelled", variant: "destructive" },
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
              {t("inventory.counts.title") || "Stock Counts"}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {t("inventory.counts.description") || "Manage stock count operations"}
            </p>
          </div>
          <StockCountDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            count={editingCount}
            onSuccess={handleDialogClose}
          >
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              {t("inventory.counts.create") || "Create Count"}
            </Button>
          </StockCountDialog>
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
              <Input
                placeholder={t("inventory.counts.search") || "Search counts..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={isRTL ? "pr-10" : "pl-10"}
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder={t("inventory.counts.status") || "Status"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.all") || "All Statuses"}</SelectItem>
                <SelectItem value={StockCountStatus.DRAFT}>
                  {t("inventory.counts.statuses.draft") || "Draft"}
                </SelectItem>
                <SelectItem value={StockCountStatus.IN_PROGRESS}>
                  {t("inventory.counts.statuses.in_progress") || "In Progress"}
                </SelectItem>
                <SelectItem value={StockCountStatus.COMPLETED}>
                  {t("inventory.counts.statuses.completed") || "Completed"}
                </SelectItem>
                <SelectItem value={StockCountStatus.CANCELLED}>
                  {t("inventory.counts.statuses.cancelled") || "Cancelled"}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Counts List */}
        {filteredCounts.length === 0 ? (
          <Card className="p-12">
            <div className="text-center">
              <ClipboardCheck className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {searchQuery || statusFilter !== "all"
                  ? t("inventory.counts.noResults")
                  : t("inventory.counts.empty")}
              </h3>
              <p className="text-muted-foreground mb-4">
                {t("inventory.counts.emptyDescription") || "Create your first stock count to get started"}
              </p>
              <StockCountDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSuccess={handleDialogClose}
              >
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  {t("inventory.counts.create") || "Create Count"}
                </Button>
              </StockCountDialog>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredCounts.map((count) => (
              <Card key={count.id} className="p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <ClipboardCheck className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold text-lg">{count.countNumber}</h3>
                      {getStatusBadge(count.status)}
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-muted-foreground">
                      <div>
                        <p className="text-xs mb-1">{t("inventory.counts.warehouse") || "Warehouse"}</p>
                        <p className="font-medium text-foreground">{count.warehouse.name}</p>
                      </div>
                      <div>
                        <p className="text-xs mb-1">{t("inventory.counts.countDate") || "Count Date"}</p>
                        <p className="font-medium text-foreground">
                          {format(new Date(count.countDate), "PPp", {
                            locale: isRTL ? ar : undefined,
                          })}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs mb-1">{t("inventory.counts.items") || "Items"}</p>
                        <p className="font-medium text-foreground">{count.items?.length || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs mb-1">{t("inventory.counts.variance") || "Total Variance"}</p>
                        <p className="font-medium text-foreground">
                          {count.items?.reduce((sum, item) => sum + Math.abs(item.variance), 0) || 0}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => navigate(`/inventory/counts/${count.id}`)}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    {t("common.view") || "View"}
                  </Button>
                  {count.status === StockCountStatus.DRAFT && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(count)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handleComplete(count)}
                        disabled={completeMutation.isPending}
                      >
                        {completeMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancel(count)}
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
                  {count.status === StockCountStatus.DRAFT && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(count)}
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

