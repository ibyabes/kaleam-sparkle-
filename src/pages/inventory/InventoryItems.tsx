import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { inventoryItemsApi, InventoryItem, FilterInventoryItemsDto } from "@/api/inventoryItemsApi";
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
  Package,
  AlertTriangle,
  Eye,
  Edit,
  Trash2,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import { InventoryItemDialog } from "@/components/inventory/InventoryItemDialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { inventoryCategoriesApi } from "@/api/inventoryCategoriesApi";

export default function InventoryItems() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { organizationId } = useAuthStore();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [lowStockFilter, setLowStockFilter] = useState<boolean>(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  const { data: categories = [], error: categoriesError } = useQuery({
    queryKey: ["inventory-categories"],
    queryFn: () => inventoryCategoriesApi.getAll(),
    enabled: !!organizationId,
    retry: 1,
    onError: (error: any) => {
      console.error("Error loading categories:", error);
    },
  });

  const filters: FilterInventoryItemsDto = useMemo(() => ({
    search: searchQuery || undefined,
    categoryId: categoryFilter !== "all" ? categoryFilter : undefined,
    lowStock: lowStockFilter || undefined,
    isActive: true,
    sortBy: "name",
    sortOrder: "ASC",
  }), [searchQuery, categoryFilter, lowStockFilter]);

  const { data: itemsData, isLoading, error: itemsError } = useQuery({
    queryKey: ["inventory-items", filters],
    queryFn: () => inventoryItemsApi.getAll(filters),
    enabled: !!organizationId,
    retry: 1,
    onError: (error: any) => {
      console.error("Error loading inventory items:", error);
      toast.error(error?.message || t("inventory.items.loadError") || "Failed to load inventory items");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => inventoryItemsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory-items"] });
      toast.success(t("inventory.items.deleted") || "Item deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.items.deleteError") || "Failed to delete item");
    },
  });

  // Safely extract items and total
  const items = useMemo(() => {
    if (!itemsData) return [];
    // Handle both array response and object with items property
    if (Array.isArray(itemsData)) {
      return itemsData;
    }
    return itemsData.items || [];
  }, [itemsData]);

  const total = useMemo(() => {
    if (!itemsData) return 0;
    if (Array.isArray(itemsData)) {
      return itemsData.length;
    }
    return itemsData.total || items.length;
  }, [itemsData, items.length]);

  const handleEdit = (item: InventoryItem) => {
    setEditingItem(item);
    setDialogOpen(true);
  };

  const handleDelete = (item: InventoryItem) => {
    if (confirm(t("inventory.items.confirmDelete") || `Delete ${item.name}?`)) {
      deleteMutation.mutate(item.id);
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingItem(null);
  };

  const isLowStock = (item: InventoryItem) => {
    if (!item.warehouseStock || item.warehouseStock.length === 0) return false;
    const totalStock = item.warehouseStock.reduce((sum, stock) => sum + stock.quantityAvailable, 0);
    return totalStock <= item.reorderPoint;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (itemsError) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-6">
          <Card className="p-12">
            <div className="text-center">
              <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {t("inventory.items.loadError") || "Failed to load inventory items"}
              </h3>
              <p className="text-muted-foreground mb-4">
                {(itemsError as any)?.message || "An error occurred while loading inventory items"}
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

  if (!organizationId) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-6">
          <Card className="p-12">
            <div className="text-center">
              <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {t("common.error") || "Error"}
              </h3>
              <p className="text-muted-foreground mb-4">
                {t("inventory.items.noOrganization") || "Organization not found. Please log out and log in again."}
              </p>
            </div>
          </Card>
        </main>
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
              {t("inventory.items.title") || "Inventory Items"}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {t("inventory.items.description") || "Manage your inventory items and stock levels"}
            </p>
          </div>
          <InventoryItemDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            item={editingItem}
            onSuccess={handleDialogClose}
          >
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              {t("inventory.items.create") || "Create Item"}
            </Button>
          </InventoryItemDialog>
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
              <Input
                placeholder={t("inventory.items.search") || "Search items..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={isRTL ? "pr-10" : "pl-10"}
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder={t("inventory.items.filterCategory") || "Category"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.all") || "All Categories"}</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {isRTL && category.nameAr ? category.nameAr : category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant={lowStockFilter ? "default" : "outline"}
              onClick={() => setLowStockFilter(!lowStockFilter)}
            >
              <AlertTriangle className="h-4 w-4 mr-2" />
              {t("inventory.items.lowStock") || "Low Stock"}
            </Button>
          </div>
        </Card>

        {/* Items List */}
        {items.length === 0 ? (
          <Card className="p-12">
            <div className="text-center">
              <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {searchQuery || categoryFilter !== "all"
                  ? t("inventory.items.noResults")
                  : t("inventory.items.empty")}
              </h3>
              <p className="text-muted-foreground mb-4">
                {t("inventory.items.emptyDescription") || "Create your first inventory item to get started"}
              </p>
              <InventoryItemDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSuccess={handleDialogClose}
              >
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  {t("inventory.items.create") || "Create Item"}
                </Button>
              </InventoryItemDialog>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const lowStock = isLowStock(item);
              const totalStock = item.warehouseStock?.reduce(
                (sum, stock) => sum + stock.quantityAvailable,
                0
              ) || 0;

              return (
                <Card key={item.id} className="p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-1">
                        {isRTL && item.nameAr ? item.nameAr : item.name}
                      </h3>
                      <p className="text-xs text-muted-foreground font-mono mb-2">
                        {item.itemCode}
                      </p>
                      {item.category && (
                        <Badge variant="outline" className="text-xs">
                          {isRTL && item.category.nameAr
                            ? item.category.nameAr
                            : item.category.name}
                        </Badge>
                      )}
                    </div>
                    {lowStock && (
                      <Badge variant="destructive" className="ml-2">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        {t("inventory.items.lowStock") || "Low Stock"}
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-2 text-sm mb-4">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {t("inventory.items.stock") || "Stock"}:
                      </span>
                      <span className="font-medium">{totalStock}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {t("inventory.items.unit") || "Unit"}:
                      </span>
                      <span className="font-medium">
                        {item.unitOfMeasure?.abbreviation || item.unitOfMeasure?.name}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {t("inventory.items.costPrice") || "Cost"}:
                      </span>
                      <span className="font-medium">
                        {typeof item.costPrice === 'number' 
                          ? item.costPrice.toFixed(2) 
                          : (Number(item.costPrice) || 0).toFixed(2)}
                      </span>
                    </div>
                    {item.barcode && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t("inventory.items.barcode") || "Barcode"}:
                        </span>
                        <span className="font-mono text-xs">{item.barcode}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 pt-4 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => navigate(`/inventory/items/${item.id}`)}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      {t("common.view") || "View"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(item)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(item)}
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
              );
            })}
          </div>
        )}

        {/* Total Count */}
        {items.length > 0 && (
          <Card className="p-4">
            <p className="text-sm text-muted-foreground text-center">
              {t("inventory.items.totalItems", { count: total }) || `Total: ${total} items`}
            </p>
          </Card>
        )}
      </main>
    </div>
  );
}

