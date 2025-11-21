import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast as sonnerToast } from "@/components/ui/sonner";
import { Loader2, Plus, Pencil, Trash2, Package } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useCurrency } from "@/hooks/useCurrency";
import { formatPrice } from "@/lib/currency";

const packageSchema = z.object({
  name: z.string().min(1, "Package name is required"),
  description: z.string().optional(),
  price: z.number().positive("Price must be positive"),
  valid_from: z.string().min(1, "Start date is required"),
  valid_to: z.string().min(1, "End date is required"),
  is_active: z.boolean().default(true),
});

type PackageFormData = z.infer<typeof packageSchema>;

interface PackageData extends PackageFormData {
  id: string;
  created_at: string;
  updated_at: string;
}

export default function PackagesManagement() {
  const { t } = useTranslation();
  const { currency } = useCurrency();
  const [loading, setLoading] = useState(false);
  const [packages, setPackages] = useState<PackageData[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<PackageData | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PackageFormData>({
    resolver: zodResolver(packageSchema),
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user.id)
        .single();

      if (!profile?.organization_id) return;
      setOrgId(profile.organization_id);

      const { data, error } = await supabase
        .from("service_packages")
        .select("*")
        .eq("organization_id", profile.organization_id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPackages(data || []);
    } catch (error) {
      console.error("Error loading packages:", error);
      sonnerToast.error(t("settings.packages.loadError"));
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: PackageFormData) => {
    if (!orgId) return;

    try {
      setLoading(true);
      
      if (editingPackage) {
        const { error } = await supabase
          .from("service_packages")
          .update({
            ...data,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingPackage.id);

        if (error) throw error;
        sonnerToast.success(t("settings.packages.updateSuccess"));
      } else {
        const { error } = await supabase
          .from("service_packages")
          .insert([{
            name: data.name,
            description: data.description,
            price: data.price,
            valid_from: data.valid_from,
            valid_to: data.valid_to,
            is_active: data.is_active,
            organization_id: orgId,
          }]);

        if (error) throw error;
        sonnerToast.success(t("settings.packages.createSuccess"));
      }

      setDialogOpen(false);
      reset();
      setEditingPackage(null);
      loadData();
    } catch (error) {
      console.error("Error saving package:", error);
      sonnerToast.error(t("settings.packages.saveError"));
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (pkg: PackageData) => {
    setEditingPackage(pkg);
    reset({
      name: pkg.name,
      description: pkg.description || "",
      price: pkg.price,
      valid_from: pkg.valid_from,
      valid_to: pkg.valid_to,
      is_active: pkg.is_active || false,
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("settings.packages.confirmDelete"))) return;

    try {
      setLoading(true);
      const { error } = await supabase
        .from("service_packages")
        .delete()
        .eq("id", id);

      if (error) throw error;
      sonnerToast.success(t("settings.packages.deleteSuccess"));
      loadData();
    } catch (error) {
      console.error("Error deleting package:", error);
      sonnerToast.error(t("settings.packages.deleteError"));
    } finally {
      setLoading(false);
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingPackage(null);
    reset({
      name: "",
      description: "",
      price: 0,
      valid_from: "",
      valid_to: "",
      is_active: true,
    });
  };

  if (loading && packages.length === 0) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">{t("settings.packages.title")}</h2>
          <p className="text-muted-foreground">{t("settings.packages.subtitle")}</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleDialogClose()}>
              <Plus className="h-4 w-4 mr-2" />
              {t("settings.packages.addPackage")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingPackage ? t("settings.packages.editPackage") : t("settings.packages.addPackage")}
              </DialogTitle>
              <DialogDescription>
                {t("settings.packages.formDescription")}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid gap-4">
                <div>
                  <Label htmlFor="name">{t("settings.packages.form.name")} *</Label>
                  <Input
                    id="name"
                    {...register("name")}
                    placeholder={t("settings.packages.form.namePlaceholder")}
                  />
                  {errors.name && (
                    <p className="text-sm text-destructive mt-1">{errors.name.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="description">{t("settings.packages.form.description")}</Label>
                  <Textarea
                    id="description"
                    {...register("description")}
                    placeholder={t("settings.packages.form.descriptionPlaceholder")}
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="price">{t("settings.packages.form.price")} *</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    {...register("price", { valueAsNumber: true })}
                    placeholder="0.00"
                  />
                  {errors.price && (
                    <p className="text-sm text-destructive mt-1">{errors.price.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="valid_from">{t("settings.packages.form.validFrom")} *</Label>
                    <Input
                      id="valid_from"
                      type="date"
                      {...register("valid_from")}
                    />
                    {errors.valid_from && (
                      <p className="text-sm text-destructive mt-1">{errors.valid_from.message}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="valid_to">{t("settings.packages.form.validTo")} *</Label>
                    <Input
                      id="valid_to"
                      type="date"
                      {...register("valid_to")}
                    />
                    {errors.valid_to && (
                      <p className="text-sm text-destructive mt-1">{errors.valid_to.message}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_active"
                    {...register("is_active")}
                  />
                  <Label htmlFor="is_active">{t("settings.packages.form.isActive")}</Label>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={handleDialogClose}>
                  {t("common.cancel")}
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {t("common.save")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {packages.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-16 w-16 text-muted-foreground opacity-20 mb-4" />
            <p className="text-muted-foreground text-center">
              {t("settings.packages.noPackages")}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => (
            <Card key={pkg.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{pkg.name}</CardTitle>
                    <CardDescription className="mt-1">
                      {pkg.description || t("common.notSpecified")}
                    </CardDescription>
                  </div>
                  <Badge variant={pkg.is_active ? "default" : "secondary"}>
                    {pkg.is_active ? t("settings.packages.active") : t("settings.packages.inactive")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <p className="text-2xl font-bold text-primary">
                      {formatPrice(pkg.price, currency)}
                    </p>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    <p>{t("settings.packages.validPeriod")}:</p>
                    <p className="font-medium">
                      {new Date(pkg.valid_from).toLocaleDateString()} - {new Date(pkg.valid_to).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(pkg)}
                      className="flex-1"
                    >
                      <Pencil className="h-3 w-3 mr-1" />
                      {t("common.edit")}
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(pkg.id)}
                      className="flex-1"
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      {t("common.delete")}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
