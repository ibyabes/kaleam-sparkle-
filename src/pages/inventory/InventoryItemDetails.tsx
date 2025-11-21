import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { inventoryItemsApi } from "@/api/inventoryItemsApi";
import { useCurrency } from "@/hooks/useCurrency";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Package,
  Loader2,
  Edit,
  AlertTriangle,
  Barcode,
  DollarSign,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { InventoryItemDialog } from "@/components/inventory/InventoryItemDialog";
import { useState } from "react";

export default function InventoryItemDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { formatCurrency } = useCurrency();
  const isRTL = i18n.language === "ar";
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: item, isLoading } = useQuery({
    queryKey: ["inventory-items", id],
    queryFn: () => inventoryItemsApi.getById(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-6">
          <Card className="p-12">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">
                {t("inventory.items.notFound") || "Item not found"}
              </h3>
              <Button onClick={() => navigate("/inventory/items")}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                {t("common.back") || "Back"}
              </Button>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  const totalStock = item.warehouseStock?.reduce(
    (sum, stock) => sum + stock.quantityAvailable,
    0
  ) || 0;
  const isLowStock = totalStock <= item.reorderPoint;

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate("/inventory/items")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t("common.back") || "Back"}
            </Button>
            <div>
              <h1 className="text-2xl font-bold">
                {isRTL && item.nameAr ? item.nameAr : item.name}
              </h1>
              <p className="text-muted-foreground text-sm font-mono">
                {item.itemCode}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isLowStock && (
              <Badge variant="destructive">
                <AlertTriangle className="h-3 w-3 mr-1" />
                {t("inventory.items.lowStock") || "Low Stock"}
              </Badge>
            )}
            {!item.isActive && (
              <Badge variant="secondary">
                {t("inventory.items.inactive") || "Inactive"}
              </Badge>
            )}
            <InventoryItemDialog
              open={dialogOpen}
              onOpenChange={setDialogOpen}
              item={item}
            >
              <Button variant="outline">
                <Edit className="h-4 w-4 mr-2" />
                {t("common.edit") || "Edit"}
              </Button>
            </InventoryItemDialog>
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                {t("inventory.items.information") || "Information"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {item.description && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {t("inventory.items.description") || "Description"}
                  </p>
                  <p>{item.description}</p>
                </div>
              )}
              {item.category && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {t("inventory.items.category") || "Category"}
                  </p>
                  <Badge variant="outline">
                    {isRTL && item.category.nameAr
                      ? item.category.nameAr
                      : item.category.name}
                  </Badge>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground mb-1">
                  {t("inventory.items.unitOfMeasure") || "Unit of Measure"}
                </p>
                <p>{item.unitOfMeasure?.abbreviation || item.unitOfMeasure?.name}</p>
              </div>
              {item.barcode && (
                <div className="flex items-center gap-2">
                  <Barcode className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      {t("inventory.items.barcode") || "Barcode"}
                    </p>
                    <p className="font-mono text-sm">{item.barcode}</p>
                  </div>
                </div>
              )}
              {item.sku && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {t("inventory.items.sku") || "SKU"}
                  </p>
                  <p className="font-mono text-sm">{item.sku}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-primary" />
                {t("inventory.items.pricing") || "Pricing"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">
                  {t("inventory.items.costPrice") || "Cost Price"}
                </p>
                <p className="text-lg font-semibold">
                  {formatCurrency(typeof item.costPrice === 'number' 
                    ? item.costPrice 
                    : (Number(item.costPrice) || 0))}
                </p>
              </div>
              {item.sellingPrice && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {t("inventory.items.sellingPrice") || "Selling Price"}
                  </p>
                  <p className="text-lg font-semibold">
                    {formatCurrency(typeof item.sellingPrice === 'number' 
                      ? item.sellingPrice 
                      : (Number(item.sellingPrice) || 0))}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                {t("inventory.items.stockLevels") || "Stock Levels"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">
                  {t("inventory.items.currentStock") || "Current Stock"}
                </p>
                <p className="text-lg font-semibold">{totalStock}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">
                  {t("inventory.items.reorderPoint") || "Reorder Point"}
                </p>
                <p className="text-lg">{item.reorderPoint}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">
                  {t("inventory.items.minStockLevel") || "Min Stock Level"}
                </p>
                <p className="text-lg">{item.minStockLevel}</p>
              </div>
              {item.maxStockLevel && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {t("inventory.items.maxStockLevel") || "Max Stock Level"}
                  </p>
                  <p className="text-lg">{item.maxStockLevel}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Warehouse Stock */}
          {item.warehouseStock && item.warehouseStock.length > 0 && (
            <Card className="md:col-span-2 lg:col-span-3">
              <CardHeader>
                <CardTitle>
                  {t("inventory.items.warehouseStock") || "Warehouse Stock"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {item.warehouseStock.map((stock) => (
                    <div key={stock.warehouseId} className="p-4 border rounded-lg">
                      <p className="font-semibold mb-2">{stock.warehouse.name}</p>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            {t("inventory.items.onHand") || "On Hand"}:
                          </span>
                          <span className="font-medium">{stock.quantityOnHand}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            {t("inventory.items.available") || "Available"}:
                          </span>
                          <span className="font-medium">{stock.quantityAvailable}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            {t("inventory.items.reserved") || "Reserved"}:
                          </span>
                          <span className="font-medium">{stock.quantityReserved}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}

