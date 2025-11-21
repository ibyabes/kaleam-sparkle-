import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { warehousesApi, Warehouse, CreateWarehouseDto, UpdateWarehouseDto } from "@/api/warehousesApi";
import { useUsers } from "@/hooks/useUsers";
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
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

const warehouseSchema = z.object({
  name: z.string().min(1, "Name is required"),
  nameAr: z.string().optional(),
  description: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  managerId: z.string().optional(),
  isDefault: z.boolean().optional(),
});

type WarehouseFormData = z.infer<typeof warehouseSchema>;

interface WarehouseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  warehouse?: Warehouse | null;
  onSuccess?: () => void;
  children?: React.ReactNode;
}

export function WarehouseDialog({
  open,
  onOpenChange,
  warehouse,
  onSuccess,
  children,
}: WarehouseDialogProps) {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { organizationId } = useAuthStore();
  const queryClient = useQueryClient();
  const { data: users = [] } = useUsers(organizationId || undefined);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<WarehouseFormData>({
    resolver: zodResolver(warehouseSchema),
    defaultValues: {
      isDefault: false,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateWarehouseDto) => warehousesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      toast.success(t("inventory.warehouses.created") || "Warehouse created successfully");
      onOpenChange(false);
      reset();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.warehouses.createError") || "Failed to create warehouse");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateWarehouseDto }) =>
      warehousesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      toast.success(t("inventory.warehouses.updated") || "Warehouse updated successfully");
      onOpenChange(false);
      reset();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.warehouses.updateError") || "Failed to update warehouse");
    },
  });

  useEffect(() => {
    if (warehouse && open) {
      reset({
        name: warehouse.name,
        nameAr: warehouse.nameAr || "",
        description: warehouse.description || "",
        address: warehouse.address || "",
        phone: warehouse.phone || "",
        email: warehouse.email || "",
        managerId: warehouse.managerId || "",
        isDefault: warehouse.isDefault || false,
      });
    } else if (!warehouse && open) {
      reset({
        name: "",
        nameAr: "",
        description: "",
        address: "",
        phone: "",
        email: "",
        managerId: "",
        isDefault: false,
      });
    }
  }, [warehouse, open, reset]);

  const onSubmit = (data: WarehouseFormData) => {
    const submitData = {
      ...data,
      nameAr: data.nameAr || null,
      description: data.description || null,
      address: data.address || null,
      phone: data.phone || null,
      email: data.email || null,
      managerId: data.managerId === "none" ? null : (data.managerId || null),
    };

    if (warehouse) {
      updateMutation.mutate({
        id: warehouse.id,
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
      <DialogContent className={isRTL ? "text-right" : "text-left"}>
        <DialogHeader>
          <DialogTitle>
            {warehouse
              ? t("inventory.warehouses.edit") || "Edit Warehouse"
              : t("inventory.warehouses.create") || "Create Warehouse"}
          </DialogTitle>
          <DialogDescription>
            {warehouse
              ? t("inventory.warehouses.editDescription") || "Update warehouse information"
              : t("inventory.warehouses.createDescription") || "Add a new warehouse to your inventory"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">
                {t("inventory.warehouses.name") || "Name"} *
              </Label>
              <Input
                id="name"
                {...register("name")}
                placeholder={t("inventory.warehouses.namePlaceholder") || "Warehouse name"}
              />
              {errors.name && (
                <p className="text-sm text-destructive mt-1">{errors.name.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="nameAr">
                {t("inventory.warehouses.nameAr") || "Name (Arabic)"}
              </Label>
              <Input
                id="nameAr"
                {...register("nameAr")}
                placeholder={t("inventory.warehouses.nameArPlaceholder") || "اسم المستودع"}
                dir="rtl"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="description">
              {t("inventory.warehouses.description") || "Description"}
            </Label>
            <Textarea
              id="description"
              {...register("description")}
              placeholder={t("inventory.warehouses.descriptionPlaceholder") || "Warehouse description"}
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="address">
              {t("inventory.warehouses.address") || "Address"}
            </Label>
            <Input
              id="address"
              {...register("address")}
              placeholder={t("inventory.warehouses.addressPlaceholder") || "Warehouse address"}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phone">
                {t("inventory.warehouses.phone") || "Phone"}
              </Label>
              <Input
                id="phone"
                {...register("phone")}
                placeholder={t("inventory.warehouses.phonePlaceholder") || "+1234567890"}
              />
            </div>
            <div>
              <Label htmlFor="email">
                {t("inventory.warehouses.email") || "Email"}
              </Label>
              <Input
                id="email"
                type="email"
                {...register("email")}
                placeholder={t("inventory.warehouses.emailPlaceholder") || "warehouse@example.com"}
              />
              {errors.email && (
                <p className="text-sm text-destructive mt-1">{errors.email.message}</p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="managerId">
              {t("inventory.warehouses.manager") || "Manager"}
            </Label>
            <Select
              value={watch("managerId") || "none"}
              onValueChange={(value) => setValue("managerId", value === "none" ? "" : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("inventory.warehouses.selectManager") || "Select manager"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{t("common.none") || "None"}</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="isDefault"
              checked={watch("isDefault")}
              onCheckedChange={(checked) => setValue("isDefault", checked)}
            />
            <Label htmlFor="isDefault" className="cursor-pointer">
              {t("inventory.warehouses.setAsDefault") || "Set as default warehouse"}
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
              {warehouse
                ? t("common.update") || "Update"
                : t("common.create") || "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

