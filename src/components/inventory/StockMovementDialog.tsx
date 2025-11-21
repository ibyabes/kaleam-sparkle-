import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useForm, useFieldArray } from "react-hook-form";
import { useCurrency } from "@/hooks/useCurrency";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  stockMovementsApi,
  StockMovement,
  CreateStockMovementDto,
  UpdateStockMovementDto,
  StockMovementType,
} from "@/api/stockMovementsApi";
import { warehousesApi } from "@/api/warehousesApi";
import { inventoryItemsApi } from "@/api/inventoryItemsApi";
import { useAuthStore } from "@/stores/useAuthStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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

const movementItemSchema = z.object({
  itemId: z.string().min(1, "Item is required"),
  quantity: z.number().min(0.01, "Quantity must be greater than 0"),
  unitCost: z.number().min(0).optional(),
  notes: z.string().optional(),
});

const movementSchema = z.object({
  type: z.nativeEnum(StockMovementType),
  warehouseId: z.string().min(1, "Warehouse is required"),
  toWarehouseId: z.string().optional(),
  movementDate: z.string().min(1, "Date is required"),
  reference: z.string().optional(),
  workOrderId: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(movementItemSchema).min(1, "At least one item is required"),
});

type MovementFormData = z.infer<typeof movementSchema>;

interface StockMovementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  movement?: StockMovement | null;
  onSuccess?: () => void;
  children?: React.ReactNode;
}

export function StockMovementDialog({
  open,
  onOpenChange,
  movement,
  onSuccess,
  children,
}: StockMovementDialogProps) {
  const { t, i18n } = useTranslation();
  const { formatCurrency } = useCurrency();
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
  } = useForm<MovementFormData>({
    resolver: zodResolver(movementSchema),
    defaultValues: {
      type: StockMovementType.RECEIPT,
      movementDate: new Date().toISOString().split("T")[0],
      items: [{ itemId: "", quantity: 0, unitCost: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateStockMovementDto) => stockMovementsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-movements"] });
      toast.success(t("inventory.movements.created") || "Movement created successfully");
      onOpenChange(false);
      reset();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.movements.createError") || "Failed to create movement");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateStockMovementDto }) =>
      stockMovementsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-movements"] });
      toast.success(t("inventory.movements.updated") || "Movement updated successfully");
      onOpenChange(false);
      reset();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.movements.updateError") || "Failed to update movement");
    },
  });

  useEffect(() => {
    if (movement && open) {
      reset({
        type: movement.type,
        warehouseId: movement.warehouseId,
        toWarehouseId: movement.toWarehouseId || "",
        movementDate: movement.movementDate.split("T")[0],
        reference: movement.reference || "",
        workOrderId: movement.workOrderId || "",
        notes: movement.notes || "",
        items: movement.items?.map((item) => ({
          itemId: item.itemId,
          quantity: item.quantity,
          unitCost: item.unitCost || 0,
          notes: item.notes || "",
        })) || [{ itemId: "", quantity: 0, unitCost: 0 }],
      });
    } else if (!movement && open) {
      reset({
        type: StockMovementType.RECEIPT,
        warehouseId: "",
        toWarehouseId: "",
        movementDate: new Date().toISOString().split("T")[0],
        reference: "",
        workOrderId: "",
        notes: "",
        items: [{ itemId: "", quantity: 0, unitCost: 0 }],
      });
    }
  }, [movement, open, reset]);

  const onSubmit = (data: MovementFormData) => {
    const submitData = {
      ...data,
      toWarehouseId: data.toWarehouseId || null,
      reference: data.reference || null,
      workOrderId: data.workOrderId || null,
      notes: data.notes || null,
      items: data.items.map((item) => ({
        itemId: item.itemId,
        quantity: item.quantity,
        unitCost: item.unitCost || 0,
        notes: item.notes || null,
      })),
    };

    if (movement) {
      updateMutation.mutate({ id: movement.id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const movementType = watch("type");
  const showToWarehouse = movementType === StockMovementType.TRANSFER;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent className={`max-w-3xl max-h-[90vh] overflow-y-auto ${isRTL ? "text-right" : "text-left"}`}>
        <DialogHeader>
          <DialogTitle>
            {movement
              ? t("inventory.movements.edit") || "Edit Movement"
              : t("inventory.movements.create") || "Create Movement"}
          </DialogTitle>
          <DialogDescription>
            {movement
              ? t("inventory.movements.editDescription") || "Update movement information"
              : t("inventory.movements.createDescription") || "Create a new stock movement"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="type">
                {t("inventory.movements.type") || "Type"} *
              </Label>
              <Select
                value={watch("type")}
                onValueChange={(value) => setValue("type", value as StockMovementType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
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
              {errors.type && (
                <p className="text-sm text-destructive mt-1">{errors.type.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="movementDate">
                {t("inventory.movements.movementDate") || "Movement Date"} *
              </Label>
              <Input
                id="movementDate"
                type="date"
                {...register("movementDate")}
              />
              {errors.movementDate && (
                <p className="text-sm text-destructive mt-1">{errors.movementDate.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="warehouseId">
                {t("inventory.movements.warehouse") || "Warehouse"} *
              </Label>
              <Select
                value={watch("warehouseId") || ""}
                onValueChange={(value) => setValue("warehouseId", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("inventory.movements.selectWarehouse") || "Select warehouse"} />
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
            {showToWarehouse && (
              <div>
                <Label htmlFor="toWarehouseId">
                  {t("inventory.movements.toWarehouse") || "To Warehouse"} *
                </Label>
                <Select
                  value={watch("toWarehouseId") || ""}
                  onValueChange={(value) => setValue("toWarehouseId", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("inventory.movements.selectToWarehouse") || "Select destination warehouse"} />
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses
                      .filter((w) => w.id !== watch("warehouseId"))
                      .map((warehouse) => (
                        <SelectItem key={warehouse.id} value={warehouse.id}>
                          {isRTL && warehouse.nameAr ? warehouse.nameAr : warehouse.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="reference">
                {t("inventory.movements.reference") || "Reference"}
              </Label>
              <Input
                id="reference"
                {...register("reference")}
                placeholder={t("inventory.movements.referencePlaceholder") || "Reference number or code"}
              />
            </div>
            <div>
              <Label htmlFor="notes">
                {t("inventory.movements.notes") || "Notes"}
              </Label>
              <Input
                id="notes"
                {...register("notes")}
                placeholder={t("inventory.movements.notesPlaceholder") || "Additional notes"}
              />
            </div>
          </div>

          {/* Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>{t("inventory.movements.items") || "Items"} *</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ itemId: "", quantity: 0, unitCost: 0 })}
              >
                <Plus className="h-4 w-4 mr-2" />
                {t("common.add") || "Add Item"}
              </Button>
            </div>
            <div className="space-y-3">
              {fields.map((field, index) => {
                const selectedItem = items.find((item) => item.id === watch(`items.${index}.itemId`));
                return (
                  <div key={field.id} className="p-4 border rounded-lg space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>
                          {t("inventory.movements.item") || "Item"} *
                        </Label>
                        <Select
                          value={watch(`items.${index}.itemId`) || ""}
                          onValueChange={(value) => {
                            setValue(`items.${index}.itemId`, value);
                            const item = items.find((i) => i.id === value);
                            if (item) {
                              setValue(`items.${index}.unitCost`, item.costPrice || 0);
                            }
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={t("inventory.movements.selectItem") || "Select item"} />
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
                          {t("inventory.movements.quantity") || "Quantity"} *
                        </Label>
                        <Input
                          type="number"
                          step="0.01"
                          {...register(`items.${index}.quantity`, { valueAsNumber: true })}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>
                          {t("inventory.movements.unitCost") || "Unit Cost"}
                        </Label>
                        <Input
                          type="number"
                          step="0.01"
                          {...register(`items.${index}.unitCost`, { valueAsNumber: true })}
                          placeholder="0.00"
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
                    {selectedItem && (
                      <p className="text-xs text-muted-foreground">
                        {t("inventory.movements.totalCost") || "Total"}:{" "}
                        {formatCurrency(
                          (watch(`items.${index}.quantity`) || 0) *
                          (watch(`items.${index}.unitCost`) || 0)
                        )}
                      </p>
                    )}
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
              {movement
                ? t("common.update") || "Update"
                : t("common.create") || "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

