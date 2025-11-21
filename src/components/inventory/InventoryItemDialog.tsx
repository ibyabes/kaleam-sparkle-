import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  inventoryItemsApi,
  InventoryItem,
  CreateInventoryItemDto,
  UpdateInventoryItemDto,
} from "@/api/inventoryItemsApi";
import { inventoryCategoriesApi } from "@/api/inventoryCategoriesApi";
import { unitsOfMeasureApi } from "@/api/unitsOfMeasureApi";
import { useAuthStore } from "@/stores/useAuthStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

const itemSchema = z.object({
  name: z.string().min(1, "Name is required"),
  nameAr: z.string().optional(),
  description: z.string().optional(),
  categoryId: z.string().optional(),
  unitOfMeasureId: z.string().min(1, "Unit of measure is required"),
  barcode: z.string().optional(),
  sku: z.string().optional(),
  costPrice: z.number().min(0).optional(),
  sellingPrice: z.number().min(0).optional(),
  reorderPoint: z.number().min(0).optional(),
  reorderQuantity: z.number().min(0).optional(),
  minStockLevel: z.number().min(0).optional(),
  maxStockLevel: z.number().min(0).optional().nullable(),
  trackQuantity: z.boolean().optional(),
  isService: z.boolean().optional(),
  imageUrl: z.string().optional(),
});

type ItemFormData = z.infer<typeof itemSchema>;

interface InventoryItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: InventoryItem | null;
  onSuccess?: () => void;
  children?: React.ReactNode;
}

export function InventoryItemDialog({
  open,
  onOpenChange,
  item,
  onSuccess,
  children,
}: InventoryItemDialogProps) {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { organizationId } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: categories = [] } = useQuery({
    queryKey: ["inventory-categories"],
    queryFn: () => inventoryCategoriesApi.getAll(),
    enabled: !!organizationId && open,
  });

  const { data: units = [] } = useQuery({
    queryKey: ["units-of-measure"],
    queryFn: () => unitsOfMeasureApi.getAll(),
    enabled: !!organizationId && open,
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ItemFormData>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      trackQuantity: true,
      isService: false,
      costPrice: 0,
      reorderPoint: 0,
      reorderQuantity: 0,
      minStockLevel: 0,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateInventoryItemDto) => inventoryItemsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory-items"] });
      toast.success(t("inventory.items.created") || "Item created successfully");
      onOpenChange(false);
      reset();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.items.createError") || "Failed to create item");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateInventoryItemDto }) =>
      inventoryItemsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory-items"] });
      toast.success(t("inventory.items.updated") || "Item updated successfully");
      onOpenChange(false);
      reset();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.items.updateError") || "Failed to update item");
    },
  });

  useEffect(() => {
    if (item && open) {
      reset({
        name: item.name,
        nameAr: item.nameAr || "",
        description: item.description || "",
        categoryId: item.categoryId || "",
        unitOfMeasureId: item.unitOfMeasureId,
        barcode: item.barcode || "",
        sku: item.sku || "",
        costPrice: item.costPrice || 0,
        sellingPrice: item.sellingPrice || undefined,
        reorderPoint: item.reorderPoint || 0,
        reorderQuantity: item.reorderQuantity || 0,
        minStockLevel: item.minStockLevel || 0,
        maxStockLevel: item.maxStockLevel || undefined,
        trackQuantity: item.trackQuantity !== false,
        isService: item.isService || false,
        imageUrl: item.imageUrl || "",
      });
    } else if (!item && open) {
      reset({
        name: "",
        nameAr: "",
        description: "",
        categoryId: "",
        unitOfMeasureId: "",
        barcode: "",
        sku: "",
        costPrice: 0,
        sellingPrice: undefined,
        reorderPoint: 0,
        reorderQuantity: 0,
        minStockLevel: 0,
        maxStockLevel: undefined,
        trackQuantity: true,
        isService: false,
        imageUrl: "",
      });
    }
  }, [item, open, reset]);

  const onSubmit = (data: ItemFormData) => {
    const submitData = {
      ...data,
      nameAr: data.nameAr || null,
      description: data.description || null,
      categoryId: data.categoryId === "none" ? null : (data.categoryId || null),
      barcode: data.barcode || null,
      sku: data.sku || null,
      sellingPrice: data.sellingPrice || null,
      maxStockLevel: data.maxStockLevel || null,
      imageUrl: data.imageUrl || null,
    };

    if (item) {
      updateMutation.mutate({
        id: item.id,
        data: submitData,
      });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent className={`max-w-2xl max-h-[90vh] overflow-y-auto ${isRTL ? "text-right" : "text-left"}`}>
        <DialogHeader>
          <DialogTitle>
            {item
              ? t("inventory.items.edit") || "Edit Item"
              : t("inventory.items.create") || "Create Item"}
          </DialogTitle>
          <DialogDescription>
            {item
              ? t("inventory.items.editDescription") || "Update item information"
              : t("inventory.items.createDescription") || "Add a new item to your inventory"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">
                {t("inventory.items.name") || "Name"} *
              </Label>
              <Input
                id="name"
                {...register("name")}
                placeholder={t("inventory.items.namePlaceholder") || "Item name"}
              />
              {errors.name && (
                <p className="text-sm text-destructive mt-1">{errors.name.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="nameAr">
                {t("inventory.items.nameAr") || "Name (Arabic)"}
              </Label>
              <Input
                id="nameAr"
                {...register("nameAr")}
                placeholder={t("inventory.items.nameArPlaceholder") || "اسم الصنف"}
                dir="rtl"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="description">
              {t("inventory.items.description") || "Description"}
            </Label>
            <Textarea
              id="description"
              {...register("description")}
              placeholder={t("inventory.items.descriptionPlaceholder") || "Item description"}
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="categoryId">
                {t("inventory.items.category") || "Category"}
              </Label>
              <Select
                value={watch("categoryId") || "none"}
                onValueChange={(value) => setValue("categoryId", value === "none" ? "" : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("inventory.items.selectCategory") || "Select category"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("common.none") || "None"}</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {isRTL && category.nameAr ? category.nameAr : category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="unitOfMeasureId">
                {t("inventory.items.unitOfMeasure") || "Unit of Measure"} *
              </Label>
              <Select
                value={watch("unitOfMeasureId") || ""}
                onValueChange={(value) => setValue("unitOfMeasureId", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("inventory.items.selectUnit") || "Select unit"} />
                </SelectTrigger>
                <SelectContent>
                  {units.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {isRTL && unit.nameAr ? unit.nameAr : unit.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.unitOfMeasureId && (
                <p className="text-sm text-destructive mt-1">{errors.unitOfMeasureId.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="barcode">
                {t("inventory.items.barcode") || "Barcode"}
              </Label>
              <Input
                id="barcode"
                {...register("barcode")}
                placeholder={t("inventory.items.barcodePlaceholder") || "Auto-generated if empty"}
              />
            </div>
            <div>
              <Label htmlFor="sku">
                {t("inventory.items.sku") || "SKU"}
              </Label>
              <Input
                id="sku"
                {...register("sku")}
                placeholder={t("inventory.items.skuPlaceholder") || "SKU code"}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="costPrice">
                {t("inventory.items.costPrice") || "Cost Price"}
              </Label>
              <Input
                id="costPrice"
                type="number"
                step="0.01"
                {...register("costPrice", { valueAsNumber: true })}
                placeholder="0.00"
              />
            </div>
            <div>
              <Label htmlFor="sellingPrice">
                {t("inventory.items.sellingPrice") || "Selling Price"}
              </Label>
              <Input
                id="sellingPrice"
                type="number"
                step="0.01"
                {...register("sellingPrice", { valueAsNumber: true })}
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="reorderPoint">
                {t("inventory.items.reorderPoint") || "Reorder Point"}
              </Label>
              <Input
                id="reorderPoint"
                type="number"
                step="0.01"
                {...register("reorderPoint", { valueAsNumber: true })}
                placeholder="0"
              />
            </div>
            <div>
              <Label htmlFor="reorderQuantity">
                {t("inventory.items.reorderQuantity") || "Reorder Quantity"}
              </Label>
              <Input
                id="reorderQuantity"
                type="number"
                step="0.01"
                {...register("reorderQuantity", { valueAsNumber: true })}
                placeholder="0"
              />
            </div>
            <div>
              <Label htmlFor="minStockLevel">
                {t("inventory.items.minStockLevel") || "Min Stock Level"}
              </Label>
              <Input
                id="minStockLevel"
                type="number"
                step="0.01"
                {...register("minStockLevel", { valueAsNumber: true })}
                placeholder="0"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="maxStockLevel">
              {t("inventory.items.maxStockLevel") || "Max Stock Level"}
            </Label>
            <Input
              id="maxStockLevel"
              type="number"
              step="0.01"
              {...register("maxStockLevel", { valueAsNumber: true })}
              placeholder={t("inventory.items.unlimited") || "Unlimited"}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="trackQuantity"
              checked={watch("trackQuantity")}
              onCheckedChange={(checked) => setValue("trackQuantity", checked)}
            />
            <Label htmlFor="trackQuantity" className="cursor-pointer">
              {t("inventory.items.trackQuantity") || "Track Quantity"}
            </Label>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="isService"
              checked={watch("isService")}
              onCheckedChange={(checked) => setValue("isService", checked)}
            />
            <Label htmlFor="isService" className="cursor-pointer">
              {t("inventory.items.isService") || "Is Service Item"}
            </Label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {t("common.cancel") || "Cancel"}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {item
                ? t("common.update") || "Update"
                : t("common.create") || "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

