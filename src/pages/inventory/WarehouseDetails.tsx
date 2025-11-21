import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { warehousesApi } from "@/api/warehousesApi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Warehouse as WarehouseIcon,
  MapPin,
  Phone,
  Mail,
  User,
  Package,
  Loader2,
  Edit,
} from "lucide-react";
import { WarehouseDialog } from "@/components/inventory/WarehouseDialog";
import { useState } from "react";

export default function WarehouseDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: warehouse, isLoading } = useQuery({
    queryKey: ["warehouses", id],
    queryFn: () => warehousesApi.getById(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!warehouse) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-6">
          <Card className="p-12">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">
                {t("inventory.warehouses.notFound") || "Warehouse not found"}
              </h3>
              <Button onClick={() => navigate("/inventory/warehouses")}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                {t("common.back") || "Back"}
              </Button>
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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate("/inventory/warehouses")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t("common.back") || "Back"}
            </Button>
            <div>
              <h1 className="text-2xl font-bold">
                {isRTL && warehouse.nameAr ? warehouse.nameAr : warehouse.name}
              </h1>
              <p className="text-muted-foreground text-sm font-mono">
                {warehouse.warehouseCode}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {warehouse.isDefault && (
              <Badge variant="default">
                {t("inventory.warehouses.default") || "Default"}
              </Badge>
            )}
            {!warehouse.isActive && (
              <Badge variant="secondary">
                {t("inventory.warehouses.inactive") || "Inactive"}
              </Badge>
            )}
            <WarehouseDialog
              open={dialogOpen}
              onOpenChange={setDialogOpen}
              warehouse={warehouse}
            >
              <Button variant="outline">
                <Edit className="h-4 w-4 mr-2" />
                {t("common.edit") || "Edit"}
              </Button>
            </WarehouseDialog>
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <WarehouseIcon className="h-5 w-5 text-primary" />
                {t("inventory.warehouses.information") || "Information"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {warehouse.description && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {t("inventory.warehouses.description") || "Description"}
                  </p>
                  <p>{warehouse.description}</p>
                </div>
              )}
              {warehouse.address && (
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      {t("inventory.warehouses.address") || "Address"}
                    </p>
                    <p>{warehouse.address}</p>
                  </div>
                </div>
              )}
              {warehouse.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      {t("inventory.warehouses.phone") || "Phone"}
                    </p>
                    <p>{warehouse.phone}</p>
                  </div>
                </div>
              )}
              {warehouse.email && (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      {t("inventory.warehouses.email") || "Email"}
                    </p>
                    <p>{warehouse.email}</p>
                  </div>
                </div>
              )}
              {warehouse.manager && (
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      {t("inventory.warehouses.manager") || "Manager"}
                    </p>
                    <p>{warehouse.manager.fullName}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                {t("inventory.warehouses.stock") || "Stock"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                {t("inventory.warehouses.stockInfo") || "Stock information will be displayed here"}
              </p>
              {/* TODO: Add stock list component */}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

