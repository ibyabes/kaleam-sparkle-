import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  stockCountsApi,
  StockCount,
  CreateStockCountDto,
  UpdateStockCountDto,
} from "@/api/stockCountsApi";
import { warehousesApi } from "@/api/warehousesApi";
import { inventoryItemsApi } from "@/api/inventoryItemsApi";
import { useAuthStore } from "@/stores/useAuthStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

const countItemSchema = z.object({
  itemId: z.string().min(1, "Item is required"),
  systemQuantity: z.number().min(0).optional(),
  countedQuantity: z.number().min(0, "Counted quantity is required"),
  notes: z.string().optional(),
});

const countSchema = z.object({
  warehouseId: z.string().min(1, "Warehouse is required"),
  countDate: z.string().min(1, "Date is required"),
  notes: z.string().optional(),
  items: z.array(countItemSchema).min(1, "At least one item is required"),
});

type CountFormData = z.infer<typeof countSchema>;

interface StockCountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count?: StockCount | null;
  onSuccess?: () => void;
  children?: React.ReactNode;
}

export function StockCountDialog({
  open,
  onOpenChange,
  count,
  onSuccess,
  children,
}: StockCountDialogProps) {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { organizationId } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: warehouses = [] } = useQuery({
    queryKey: ["warehouses"],
    queryFn: () => warehousesApi.getAll(),
    enabled: !!organizationId && open,
  });

  const { data: itemsData } = useQuery({
    queryKey: ["inventory-items"],
    queryFn: () => inventoryItemsApi.getAll({ isActive: true }),
    enabled: !!organizationId && open,
  });

  const items = itemsData?.items || [];

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    control,
    formState: { errors },
  } = useForm<CountFormData>({
    resolver: zodResolver(countSchema),
    defaultValues: {
      countDate: new Date().toISOString().split("T")[0],
      items: [{ itemId: "", systemQuantity: 0, countedQuantity: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateStockCountDto) => stockCountsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-counts"] });
      toast.success(t("inventory.counts.created") || "Count created successfully");
      onOpenChange(false);
      reset();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.counts.createError") || "Failed to create count");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateStockCountDto }) =>
      stockCountsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-counts"] });
      toast.success(t("inventory.counts.updated") || "Count updated successfully");
      onOpenChange(false);
      reset();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.counts.updateError") || "Failed to update count");
    },
  });

  useEffect(() => {
    if (count && open) {
      reset({
        warehouseId: count.warehouseId,
        countDate: count.countDate.split("T")[0],
        notes: count.notes || "",
        items: count.items?.map((item) => ({
          itemId: item.itemId,
          systemQuantity: item.systemQuantity || 0,
          countedQuantity: item.countedQuantity,
          notes: item.notes || "",
        })) || [{ itemId: "", systemQuantity: 0, countedQuantity: 0 }],
      });
    } else if (!count && open) {
      reset({
        warehouseId: "",
        countDate: new Date().toISOString().split("T")[0],
        notes: "",
        items: [{ itemId: "", systemQuantity: 0, countedQuantity: 0 }],
      });
    }
  }, [count, open, reset]);

  // Fetch system quantity when item is selected
  useEffect(() => {
    if (open && warehouses.length > 0 && items.length > 0) {
      fields.forEach((field, index) => {
        const itemId = watch(`items.${index}.itemId`);
        const warehouseId = watch("warehouseId");
        if (itemId && warehouseId) {
          const item = items.find((i) => i.id === itemId);
          if (item && item.warehouseStock) {
            const stock = item.warehouseStock.find((s) => s.warehouseId === warehouseId);
            if (stock) {
              setValue(`items.${index}.systemQuantity`, stock.quantityAvailable);
            }
          }
        }
      });
    }
  }, [watch("warehouseId"), open, fields, items, warehouses, setValue, watch]);

  const onSubmit = (data: CountFormData) => {
    const submitData = {
      ...data,
      notes: data.notes || null,
      items: data.items.map((item) => ({
        itemId: item.itemId,
        systemQuantity: item.systemQuantity || 0,
        countedQuantity: item.countedQuantity,
        notes: item.notes || null,
      })),
    };

    if (count) {
      updateMutation.mutate({ id: count.id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent className={`max-w-3xl max-h-[90vh] overflow-y-auto ${isRTL ? "text-right" : "text-left"}`}>
        <DialogHeader>
          <DialogTitle>
            {count
              ? t("inventory.counts.edit") || "Edit Count"
              : t("inventory.counts.create") || "Create Count"}
          </DialogTitle>
          <DialogDescription>
            {count
              ? t("inventory.counts.editDescription") || "Update count information"
              : t("inventory.counts.createDescription") || "Create a new stock count"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="warehouseId">
                {t("inventory.counts.warehouse") || "Warehouse"} *
              </Label>
              <Select
                value={watch("warehouseId") || ""}
                onValueChange={(value) => setValue("warehouseId", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("inventory.counts.selectWarehouse") || "Select warehouse"} />
                </SelectTrigger>
                <SelectContent>
                  {warehouses.map((warehouse) => (
                    <SelectItem key={warehouse.id} value={warehouse.id}>
                      {isRTL && warehouse.nameAr ? warehouse.nameAr : warehouse.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.warehouseId && (
                <p className="text-sm text-destructive mt-1">{errors.warehouseId.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="countDate">
                {t("inventory.counts.countDate") || "Count Date"} *
              </Label>
              <Input
                id="countDate"
                type="date"
                {...register("countDate")}
              />
              {errors.countDate && (
                <p className="text-sm text-destructive mt-1">{errors.countDate.message}</p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="notes">
              {t("inventory.counts.notes") || "Notes"}
            </Label>
            <Input
              id="notes"
              {...register("notes")}
              placeholder={t("inventory.counts.notesPlaceholder") || "Additional notes"}
            />
          </div>

          {/* Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>{t("inventory.counts.items") || "Items"} *</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ itemId: "", systemQuantity: 0, countedQuantity: 0 })}
              >
                <Plus className="h-4 w-4 mr-2" />
                {t("common.add") || "Add Item"}
              </Button>
            </div>
            <div className="space-y-3">
              {fields.map((field, index) => {
                const selectedItem = items.find((item) => item.id === watch(`items.${index}.itemId`));
                const systemQty = watch(`items.${index}.systemQuantity`) || 0;
                const countedQty = watch(`items.${index}.countedQuantity`) || 0;
                const variance = countedQty - systemQty;

                return (
                  <div key={field.id} className="p-4 border rounded-lg space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>
                          {t("inventory.counts.item") || "Item"} *
                        </Label>
                        <Select
                          value={watch(`items.${index}.itemId`) || ""}
                          onValueChange={(value) => {
                            setValue(`items.${index}.itemId`, value);
                            const item = items.find((i) => i.id === value);
                            if (item && watch("warehouseId")) {
                              const stock = item.warehouseStock?.find(
                                (s) => s.warehouseId === watch("warehouseId")
                              );
                              if (stock) {
                                setValue(`items.${index}.systemQuantity`, stock.quantityAvailable);
                              }
                            }
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={t("inventory.counts.selectItem") || "Select item"} />
                          </SelectTrigger>
                          <SelectContent>
                            {items.map((item) => (
                              <SelectItem key={item.id} value={item.id}>
                                {isRTL && item.nameAr ? item.nameAr : item.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>
                          {t("inventory.counts.countedQuantity") || "Counted Quantity"} *
                        </Label>
                        <Input
                          type="number"
                          step="0.01"
                          {...register(`items.${index}.countedQuantity`, { valueAsNumber: true })}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label>
                          {t("inventory.counts.systemQuantity") || "System Quantity"}
                        </Label>
                        <Input
                          type="number"
                          step="0.01"
                          {...register(`items.${index}.systemQuantity`, { valueAsNumber: true })}
                          readOnly
                          className="bg-muted"
                        />
                      </div>
                      <div>
                        <Label>
                          {t("inventory.counts.variance") || "Variance"}
                        </Label>
                        <Input
                          type="number"
                          value={variance.toFixed(2)}
                          readOnly
                          className={`bg-muted ${variance !== 0 ? (variance > 0 ? "text-green-600" : "text-red-600") : ""}`}
                        />
                      </div>
                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => remove(index)}
                          disabled={fields.length === 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {errors.items && (
              <p className="text-sm text-destructive mt-1">{errors.items.message}</p>
            )}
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
              {count
                ? t("common.update") || "Update"
                : t("common.create") || "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

