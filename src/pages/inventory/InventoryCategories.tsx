import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { inventoryCategoriesApi, InventoryCategory, CreateInventoryCategoryDto } from "@/api/inventoryCategoriesApi";
import { useAuthStore } from "@/stores/useAuthStore";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Search,
  Loader2,
  FolderTree,
  Edit,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { CategoryDialog } from "@/components/inventory/CategoryDialog";

export default function InventoryCategories() {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { organizationId } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["inventory-categories"],
    queryFn: () => inventoryCategoriesApi.getAll(),
    enabled: !!organizationId,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => inventoryCategoriesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory-categories"] });
      toast.success(t("inventory.categories.deleted") || "Category deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.categories.deleteError") || "Failed to delete category");
    },
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<InventoryCategory | null>(null);

  const filteredCategories = useMemo(() => {
    if (!categories) return [];
    return categories.filter((category) => {
      const name = (isRTL && category.nameAr ? category.nameAr : category.name) || "";
      return name.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [categories, searchQuery, isRTL]);

  const handleEdit = (category: InventoryCategory) => {
    setEditingCategory(category);
    setDialogOpen(true);
  };

  const handleDelete = (category: InventoryCategory) => {
    if (confirm(t("inventory.categories.confirmDelete") || `Delete ${category.name}?`)) {
      deleteMutation.mutate(category.id);
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingCategory(null);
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
              {t("inventory.categories.title") || "Inventory Categories"}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {t("inventory.categories.description") || "Manage inventory item categories"}
            </p>
          </div>
          <CategoryDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            category={editingCategory}
            onSuccess={handleDialogClose}
          >
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              {t("inventory.categories.create") || "Create Category"}
            </Button>
          </CategoryDialog>
        </div>

        {/* Search */}
        <Card className="p-4">
          <div className="relative">
            <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
            <Input
              placeholder={t("inventory.categories.search") || "Search categories..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={isRTL ? "pr-10" : "pl-10"}
            />
          </div>
        </Card>

        {/* Categories List */}
        {filteredCategories.length === 0 ? (
          <Card className="p-12">
            <div className="text-center">
              <FolderTree className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {searchQuery ? t("inventory.categories.noResults") : t("inventory.categories.empty")}
              </h3>
              <p className="text-muted-foreground mb-4">
                {t("inventory.categories.emptyDescription") || "Create your first category to get started"}
              </p>
              <CategoryDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSuccess={handleDialogClose}
              >
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  {t("inventory.categories.create") || "Create Category"}
                </Button>
              </CategoryDialog>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredCategories.map((category) => (
              <Card key={category.id} className="p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <FolderTree className="h-5 w-5 text-primary" />
                    <div>
                      <h3 className="font-semibold text-lg">
                        {isRTL && category.nameAr ? category.nameAr : category.name}
                      </h3>
                      {category.parent && (
                        <p className="text-xs text-muted-foreground">
                          {t("inventory.categories.parent") || "Parent"}: {isRTL && category.parent.nameAr ? category.parent.nameAr : category.parent.name}
                        </p>
                      )}
                    </div>
                  </div>
                  {!category.isActive && (
                    <Badge variant="secondary" className="text-xs">
                      {t("inventory.categories.inactive") || "Inactive"}
                    </Badge>
                  )}
                </div>

                {category.description && (
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                    {category.description}
                  </p>
                )}

                <div className="flex gap-2 pt-4 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleEdit(category)}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    {t("common.edit") || "Edit"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(category)}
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

