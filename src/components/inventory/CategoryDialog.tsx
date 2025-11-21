import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  inventoryCategoriesApi,
  InventoryCategory,
  CreateInventoryCategoryDto,
  UpdateInventoryCategoryDto,
} from "@/api/inventoryCategoriesApi";
import { useQuery } from "@tanstack/react-query";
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
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

const categorySchema = z.object({
  name: z.string().min(1, "Name is required"),
  nameAr: z.string().optional(),
  description: z.string().optional(),
  parentId: z.string().optional(),
});

type CategoryFormData = z.infer<typeof categorySchema>;

interface CategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: InventoryCategory | null;
  onSuccess?: () => void;
  children?: React.ReactNode;
}

export function CategoryDialog({
  open,
  onOpenChange,
  category,
  onSuccess,
  children,
}: CategoryDialogProps) {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { organizationId } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: categories = [] } = useQuery({
    queryKey: ["inventory-categories"],
    queryFn: () => inventoryCategoriesApi.getAll(),
    enabled: !!organizationId && open,
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateInventoryCategoryDto) => inventoryCategoriesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory-categories"] });
      toast.success(t("inventory.categories.created") || "Category created successfully");
      onOpenChange(false);
      reset();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.categories.createError") || "Failed to create category");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateInventoryCategoryDto }) =>
      inventoryCategoriesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory-categories"] });
      toast.success(t("inventory.categories.updated") || "Category updated successfully");
      onOpenChange(false);
      reset();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message || t("inventory.categories.updateError") || "Failed to update category");
    },
  });

  useEffect(() => {
    if (category && open) {
      reset({
        name: category.name,
        nameAr: category.nameAr || "",
        description: category.description || "",
        parentId: category.parentId || "",
      });
    } else if (!category && open) {
      reset({
        name: "",
        nameAr: "",
        description: "",
        parentId: "",
      });
    }
  }, [category, open, reset]);

  const onSubmit = (data: CategoryFormData) => {
    const submitData = {
      ...data,
      nameAr: data.nameAr || null,
      description: data.description || null,
      parentId: data.parentId === "none" ? null : (data.parentId || null),
    };

    if (category) {
      updateMutation.mutate({
        id: category.id,
        data: submitData,
      });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const availableParents = categories.filter((c) => c.id !== category?.id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent className={isRTL ? "text-right" : "text-left"}>
        <DialogHeader>
          <DialogTitle>
            {category
              ? t("inventory.categories.edit") || "Edit Category"
              : t("inventory.categories.create") || "Create Category"}
          </DialogTitle>
          <DialogDescription>
            {category
              ? t("inventory.categories.editDescription") || "Update category information"
              : t("inventory.categories.createDescription") || "Add a new category"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">
                {t("inventory.categories.name") || "Name"} *
              </Label>
              <Input
                id="name"
                {...register("name")}
                placeholder={t("inventory.categories.namePlaceholder") || "Category name"}
              />
              {errors.name && (
                <p className="text-sm text-destructive mt-1">{errors.name.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="nameAr">
                {t("inventory.categories.nameAr") || "Name (Arabic)"}
              </Label>
              <Input
                id="nameAr"
                {...register("nameAr")}
                placeholder={t("inventory.categories.nameArPlaceholder") || "اسم الفئة"}
                dir="rtl"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="description">
              {t("inventory.categories.description") || "Description"}
            </Label>
            <Textarea
              id="description"
              {...register("description")}
              placeholder={t("inventory.categories.descriptionPlaceholder") || "Category description"}
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="parentId">
              {t("inventory.categories.parent") || "Parent Category"}
            </Label>
            <Select
              value={watch("parentId") || "none"}
              onValueChange={(value) => setValue("parentId", value === "none" ? "" : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("inventory.categories.selectParent") || "Select parent category"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{t("common.none") || "None"}</SelectItem>
                {availableParents.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {isRTL && cat.nameAr ? cat.nameAr : cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
              {category
                ? t("common.update") || "Update"
                : t("common.create") || "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

