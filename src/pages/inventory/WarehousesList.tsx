import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { warehousesApi, Warehouse, CreateWarehouseDto } from "@/api/warehousesApi";
import { useAuthStore } from "@/stores/useAuthStore";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Plus,
  Search,
  Loader2,
  Warehouse as WarehouseIcon,
  MapPin,
  Phone,
  Mail,
  Edit,
  Trash2,
  Eye,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { WarehouseDialog } from "@/components/inventory/WarehouseDialog";

export default function WarehousesList() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { organizationId } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: warehouses = [], isLoading } = useQuery({
    queryKey: ["warehouses"],
    queryFn: () => warehousesApi.getAll(),
    enabled: !!organizationId,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => warehousesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      toast.success(t("inventory.warehouses.deleted") || "Warehouse deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.warehouses.deleteError") || "Failed to delete warehouse");
    },
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null);

  const filteredWarehouses = useMemo(() => {
    if (!warehouses) return [];
    return warehouses.filter((warehouse) => {
      const name = (isRTL && warehouse.nameAr ? warehouse.nameAr : warehouse.name) || "";
      const code = warehouse.warehouseCode || "";
      return (
        name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        code.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [warehouses, searchQuery, isRTL]);

  const handleEdit = (warehouse: Warehouse) => {
    setEditingWarehouse(warehouse);
    setDialogOpen(true);
  };

  const handleDelete = (warehouse: Warehouse) => {
    if (confirm(t("inventory.warehouses.confirmDelete") || `Delete ${warehouse.name}?`)) {
      deleteMutation.mutate(warehouse.id);
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingWarehouse(null);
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
              {t("inventory.warehouses.title") || "Warehouses"}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {t("inventory.warehouses.description") || "Manage your warehouses and storage locations"}
            </p>
          </div>
          <WarehouseDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            warehouse={editingWarehouse}
            onSuccess={handleDialogClose}
          >
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              {t("inventory.warehouses.create") || "Create Warehouse"}
            </Button>
          </WarehouseDialog>
        </div>

        {/* Search */}
        <Card className="p-4">
          <div className="relative">
            <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
            <Input
              placeholder={t("inventory.warehouses.search") || "Search warehouses..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={isRTL ? "pr-10" : "pl-10"}
            />
          </div>
        </Card>

        {/* Warehouses List */}
        {filteredWarehouses.length === 0 ? (
          <Card className="p-12">
            <div className="text-center">
              <WarehouseIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {searchQuery ? t("inventory.warehouses.noResults") : t("inventory.warehouses.empty")}
              </h3>
              <p className="text-muted-foreground mb-4">
                {t("inventory.warehouses.emptyDescription") || "Create your first warehouse to get started"}
              </p>
              <WarehouseDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSuccess={handleDialogClose}
              >
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  {t("inventory.warehouses.create") || "Create Warehouse"}
                </Button>
              </WarehouseDialog>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredWarehouses.map((warehouse) => (
              <Card key={warehouse.id} className="p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <WarehouseIcon className="h-5 w-5 text-primary" />
                    <div>
                      <h3 className="font-semibold text-lg">
                        {isRTL && warehouse.nameAr ? warehouse.nameAr : warehouse.name}
                      </h3>
                      <p className="text-xs text-muted-foreground font-mono">
                        {warehouse.warehouseCode}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {warehouse.isDefault && (
                      <Badge variant="default" className="text-xs">
                        {t("inventory.warehouses.default") || "Default"}
                      </Badge>
                    )}
                    {!warehouse.isActive && (
                      <Badge variant="secondary" className="text-xs">
                        {t("inventory.warehouses.inactive") || "Inactive"}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="space-y-2 text-sm text-muted-foreground mb-4">
                  {warehouse.address && (
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 mt-0.5" />
                      <span className="line-clamp-2">{warehouse.address}</span>
                    </div>
                  )}
                  {warehouse.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      <span>{warehouse.phone}</span>
                    </div>
                  )}
                  {warehouse.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      <span>{warehouse.email}</span>
                    </div>
                  )}
                  {warehouse.manager && (
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      <span>{warehouse.manager.fullName}</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-4 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => navigate(`/inventory/warehouses/${warehouse.id}`)}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    {t("common.view") || "View"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(warehouse)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(warehouse)}
                    disabled={deleteMutation.isPending}
                  >
                    {deleteMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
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

