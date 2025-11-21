import { useState, useEffect, useMemo, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Pencil, Trash2, FolderOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCurrency } from "@/hooks/useCurrency";
import { formatPrice, safeNumber } from "@/lib/currency";
import { useAuthStore } from "@/stores/useAuthStore";
import { useServices, useServiceGroups, useCreateServiceGroup, useUpdateServiceGroup, useDeleteServiceGroup, useCreateService, useUpdateService, useDeleteService } from "@/hooks/useServices";
import { toast } from "sonner";

const serviceSchema = z.object({
  name: z.string().min(1, "Service name is required"),
  name_ar: z.string().optional(),
  description: z.string().optional(),
  description_ar: z.string().optional(),
  group_id: z.string().optional(),
  sedan_price: z.number().min(0).optional(),
  suv_price: z.number().min(0).optional(),
  motorcycle_price: z.number().min(0).optional(),
  truck_price: z.number().min(0).optional(),
  estimated_time: z.number().int().positive().optional(),
  tax_percentage: z.number().min(0).max(100).optional(),
  commission_enabled: z.boolean().optional(),
  is_active: z.boolean().optional(),
});

type ServiceFormData = z.infer<typeof serviceSchema>;

interface Service {
  id: string;
  name: string;
  name_ar?: string;
  description?: string;
  description_ar?: string;
  group_id?: string;
  sedan_price?: number;
  suv_price?: number;
  motorcycle_price?: number;
  truck_price?: number;
  estimated_time?: number;
  tax_percentage?: number;
  commission_enabled?: boolean;
  is_active?: boolean;
}

interface ServiceGroup {
  id: string;
  name: string;
  name_ar?: string;
  icon?: string;
}

export default function ServicesManagement() {
  const { t } = useTranslation();
  const { toast: toastFn } = useToast();
  const { currency } = useCurrency();
  const { organizationId } = useAuthStore();
  const { data: servicesData = [], isLoading: servicesLoading } = useServices(organizationId);
  const { data: groupsData = [], isLoading: groupsLoading } = useServiceGroups(organizationId);
  const createGroupMutation = useCreateServiceGroup();
  const updateGroupMutation = useUpdateServiceGroup();
  const deleteGroupMutation = useDeleteServiceGroup();
  const createServiceMutation = useCreateService();
  const updateServiceMutation = useUpdateService();
  const deleteServiceMutation = useDeleteService();
  
  const [loading, setLoading] = useState(false);
  const [services, setServices] = useState<Service[]>([]);
  const [groups, setGroups] = useState<ServiceGroup[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [groupDialogOpen, setGroupDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [editingGroup, setEditingGroup] = useState<ServiceGroup | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<ServiceGroup | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ServiceFormData>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      commission_enabled: true,
      is_active: true,
    },
  });

  // Memoize mapped data to prevent infinite loops
  // Only update when data actually changes (by comparing IDs)
  const mappedServices = useMemo(() => {
    try {
      if (!servicesData || servicesData.length === 0) return [];
      
      return servicesData.map(s => ({
        id: s.id,
        name: s.name,
        name_ar: s.nameAr || undefined,
        description: s.description || undefined,
        description_ar: s.descriptionAr || undefined,
        group_id: s.groupId || undefined,
        sedan_price: safeNumber(s.basePrice),
        suv_price: s.suvPrice !== null && s.suvPrice !== undefined ? safeNumber(s.suvPrice) : undefined,
        motorcycle_price: s.motorcyclePrice !== null && s.motorcyclePrice !== undefined ? safeNumber(s.motorcyclePrice) : undefined,
        truck_price: s.truckPrice !== null && s.truckPrice !== undefined ? safeNumber(s.truckPrice) : undefined,
        estimated_time: s.estimatedMinutes !== null && s.estimatedMinutes !== undefined ? safeNumber(s.estimatedMinutes) : undefined,
        tax_percentage: s.taxPercent !== null && s.taxPercent !== undefined ? safeNumber(s.taxPercent) : undefined,
        commission_enabled: undefined,
        is_active: s.isActive ?? true,
      }));
    } catch (error) {
      console.error("Error mapping services data:", error);
      return [];
    }
  }, [servicesData]);

  const mappedGroups = useMemo(() => {
    try {
      if (!groupsData || groupsData.length === 0) return [];
      
      return groupsData.map(g => ({
        id: g.id,
        name: g.name,
        name_ar: g.description || undefined,
        icon: undefined,
      }));
    } catch (error) {
      console.error("Error mapping groups data:", error);
      return [];
    }
  }, [groupsData]);

  // Update state only when mapped data actually changes - prevent infinite loops
  // Use string comparison of IDs to detect real changes
  const servicesIdsString = useMemo(() => 
    mappedServices.map(s => s.id).sort().join(','), 
    [mappedServices]
  );
  const groupsIdsString = useMemo(() => 
    mappedGroups.map(g => g.id).sort().join(','), 
    [mappedGroups]
  );

  const prevServicesIdsRef = useRef<string>('');
  const prevGroupsIdsRef = useRef<string>('');

  useEffect(() => {
    // Only update if IDs actually changed
    if (servicesIdsString !== prevServicesIdsRef.current) {
      setServices(mappedServices);
      prevServicesIdsRef.current = servicesIdsString;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servicesIdsString]);

  useEffect(() => {
    // Only update if IDs actually changed
    if (groupsIdsString !== prevGroupsIdsRef.current) {
      setGroups(mappedGroups);
      prevGroupsIdsRef.current = groupsIdsString;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupsIdsString]);

  const onSubmit = async (data: ServiceFormData) => {
    if (!organizationId || !data.name) {
      toast.error("Please fill all required fields (name is required)");
      return;
    }

    if (!data.group_id) {
      toast.error("Please select a service group");
      return;
    }

    try {
      setLoading(true);
      
      // Build service data matching the backend DTO exactly
      // Only include properties that are defined in CreateServiceDto
      const serviceData: {
        name: string;
        groupId: string;
        basePrice: number;
        nameAr?: string;
        description?: string;
        descriptionAr?: string;
        suvPrice?: number;
        truckPrice?: number;
        motorcyclePrice?: number;
        estimatedMinutes?: number;
        taxPercent?: number;
      } = {
        name: data.name.trim(),
        groupId: data.group_id!,
        basePrice: Number(data.sedan_price) || 0,
      };

      // Only include optional fields if they have actual values (not empty strings)
      const nameArValue = data.name_ar?.trim();
      if (nameArValue && nameArValue.length > 0) {
        serviceData.nameAr = nameArValue;
      }
      
      const descriptionValue = data.description?.trim();
      if (descriptionValue && descriptionValue.length > 0) {
        serviceData.description = descriptionValue;
      }
      
      const descriptionArValue = data.description_ar?.trim();
      if (descriptionArValue && descriptionArValue.length > 0) {
        serviceData.descriptionAr = descriptionArValue;
      }
      
      if (data.suv_price !== undefined && data.suv_price !== null && data.suv_price !== 0) {
        serviceData.suvPrice = Number(data.suv_price);
      }
      if (data.truck_price !== undefined && data.truck_price !== null && data.truck_price !== 0) {
        serviceData.truckPrice = Number(data.truck_price);
      }
      if (data.motorcycle_price !== undefined && data.motorcycle_price !== null && data.motorcycle_price !== 0) {
        serviceData.motorcyclePrice = Number(data.motorcycle_price);
      }
      if (data.estimated_time !== undefined && data.estimated_time !== null && data.estimated_time !== 0) {
        serviceData.estimatedMinutes = Number(data.estimated_time);
      }
      if (data.tax_percentage !== undefined && data.tax_percentage !== null && data.tax_percentage !== 0) {
        serviceData.taxPercent = Number(data.tax_percentage);
      }
      
      // Note: commission_enabled and is_active are NOT in the backend DTO,
      // so we intentionally don't send them to avoid validation errors
      
      if (editingService) {
        await updateServiceMutation.mutateAsync({
          id: editingService.id,
          data: serviceData,
        });
        toast.success(t("services.updateSuccess"));
      } else {
        await createServiceMutation.mutateAsync(serviceData);
        toast.success(t("services.createSuccess"));
      }

      setDialogOpen(false);
      reset();
      setEditingService(null);
      // React Query will automatically refetch
    } catch (error: any) {
      console.error("Error saving service:", error);
      const errorMessage = error?.response?.data?.message || error?.message || t("services.errorSaving");
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (service: Service) => {
    setEditingService(service);
    Object.keys(service).forEach((key) => {
      setValue(key as keyof ServiceFormData, service[key as keyof Service] as any);
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("services.confirmDelete"))) return;

    try {
      setLoading(true);
      await deleteServiceMutation.mutateAsync(id);
      toast.success(t("services.deleteSuccess"));
      // React Query will automatically refetch
    } catch (error: any) {
      console.error("Error deleting service:", error);
      const errorMessage = error?.response?.data?.message || error?.message || t("services.errorDeleting");
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleEditGroup = (group: ServiceGroup) => {
    setEditingGroup(group);
    setGroupDialogOpen(true);
  };

  const handleCreateGroup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!organizationId) {
      toast.error("Organization not found. Please ensure you are associated with an organization.");
      return;
    }

    const formData = new FormData(e.currentTarget);
    const groupData = {
      name: formData.get("name") as string,
      description: formData.get("name_ar") as string || undefined,
    };

    try {
      setLoading(true);
      
      if (editingGroup) {
        await updateGroupMutation.mutateAsync({
          id: editingGroup.id,
          data: groupData,
        });
        toast.success(t("services.groupUpdateSuccess"));
      } else {
        await createGroupMutation.mutateAsync(groupData);
        toast.success(t("services.groupCreateSuccess"));
      }
      
      setGroupDialogOpen(false);
      setEditingGroup(null);
      // React Query will automatically refetch
    } catch (error: any) {
      console.error("Error saving group:", error);
      const errorMessage = error?.response?.data?.message || error?.message || t("services.groupErrorSaving");
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!deletingGroup) return;

    try {
      setLoading(true);
      
      // Delete the group (backend should handle unassigning services)
      await deleteGroupMutation.mutateAsync(deletingGroup.id);
      
      toast.success(t("services.groupDeleteSuccess"));
      setDeletingGroup(null);
      // React Query will automatically refetch
    } catch (error: any) {
      console.error("Error deleting group:", error);
      const errorMessage = error?.response?.data?.message || error?.message || t("services.groupErrorDeleting");
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Show loading state
  if (servicesLoading || groupsLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  // Safely calculate grouped services
  const groupedServices = (groups || []).reduce((acc, group) => {
    if (group && group.id) {
      acc[group.id] = (services || []).filter(s => s && s.group_id === group.id);
    }
    return acc;
  }, {} as Record<string, Service[]>);

  const ungroupedServices = (services || []).filter(s => !s || !s.group_id);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-foreground">{t("services.title")}</h2>
          <p className="text-muted-foreground">{t("services.description")}</p>
        </div>
        <div className="flex gap-2">
          <Dialog 
            open={groupDialogOpen} 
            onOpenChange={(open) => {
              setGroupDialogOpen(open);
              if (!open) {
                setEditingGroup(null);
              }
            }}
          >
            <DialogTrigger asChild>
              <Button variant="outline">
                <FolderOpen className="mr-2 h-4 w-4" />
                {t("services.addGroup")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingGroup ? t("services.editGroup") : t("services.addGroup")}
                </DialogTitle>
                <DialogDescription>{t("services.groupDescription")}</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateGroup} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="group-name">{t("services.groupName")}</Label>
                  <Input 
                    id="group-name" 
                    name="name" 
                    defaultValue={editingGroup?.name || ""}
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="group-name-ar">{t("services.groupNameAr")}</Label>
                  <Input 
                    id="group-name-ar" 
                    name="name_ar"
                    defaultValue={editingGroup?.name_ar || ""}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="group-icon">{t("services.groupIcon")}</Label>
                  <Input 
                    id="group-icon" 
                    name="icon" 
                    placeholder="🚗"
                    defaultValue={editingGroup?.icon || ""}
                  />
                </div>
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingGroup ? t("services.updateGroup") : t("services.createGroup")}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) {
              reset();
              setEditingService(null);
            }
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                {t("services.addService")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingService ? t("services.editService") : t("services.addService")}
                </DialogTitle>
                <DialogDescription>{t("services.serviceDescription")}</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">{t("services.serviceName")}</Label>
                    <Input id="name" {...register("name")} />
                    {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="name_ar">{t("services.serviceNameAr")}</Label>
                    <Input id="name_ar" {...register("name_ar")} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="description">{t("services.description")}</Label>
                    <Textarea id="description" {...register("description")} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description_ar">{t("services.descriptionAr")}</Label>
                    <Textarea id="description_ar" {...register("description_ar")} />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="group_id">{t("services.serviceGroup")}</Label>
                  <Select
                    value={watch("group_id") || ""}
                    onValueChange={(value) => setValue("group_id", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("services.selectGroup")} />
                    </SelectTrigger>
                    <SelectContent>
                      {(groups || []).map((group) => (
                        <SelectItem key={group.id} value={group.id}>
                          {group.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="sedan_price">{t("services.sedanPrice")}</Label>
                    <Input
                      id="sedan_price"
                      type="number"
                      step="0.01"
                      {...register("sedan_price", { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="suv_price">{t("services.suvPrice")}</Label>
                    <Input
                      id="suv_price"
                      type="number"
                      step="0.01"
                      {...register("suv_price", { valueAsNumber: true })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="motorcycle_price">{t("services.motorcyclePrice")}</Label>
                    <Input
                      id="motorcycle_price"
                      type="number"
                      step="0.01"
                      {...register("motorcycle_price", { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="truck_price">{t("services.truckPrice")}</Label>
                    <Input
                      id="truck_price"
                      type="number"
                      step="0.01"
                      {...register("truck_price", { valueAsNumber: true })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="estimated_time">{t("services.estimatedTime")}</Label>
                    <Input
                      id="estimated_time"
                      type="number"
                      placeholder={t("services.estimatedTimePlaceholder")}
                      {...register("estimated_time", { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tax_percentage">{t("services.taxPercentage")}</Label>
                    <Input
                      id="tax_percentage"
                      type="number"
                      step="0.01"
                      {...register("tax_percentage", { valueAsNumber: true })}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <Label htmlFor="commission_enabled">{t("services.commissionEnabled")}</Label>
                    <p className="text-sm text-muted-foreground">{t("services.commissionDescription")}</p>
                  </div>
                  <Switch
                    id="commission_enabled"
                    checked={watch("commission_enabled")}
                    onCheckedChange={(checked) => setValue("commission_enabled", checked)}
                  />
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <Label htmlFor="is_active">{t("services.isActive")}</Label>
                    <p className="text-sm text-muted-foreground">{t("services.isActiveDescription")}</p>
                  </div>
                  <Switch
                    id="is_active"
                    checked={watch("is_active")}
                    onCheckedChange={(checked) => setValue("is_active", checked)}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setDialogOpen(false);
                      reset();
                      setEditingService(null);
                    }}
                  >
                    {t("services.cancel")}
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {editingService ? t("services.update") : t("services.create")}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {loading && services.length === 0 ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-6">
          {(groups || []).map((group) => (
            <Card key={group.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    {group.icon && <span>{group.icon}</span>}
                    {group.name}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEditGroup(group)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingGroup(group)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {groupedServices[group.id]?.map((service) => (
                    <div
                      key={service.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent"
                    >
                      <div className="flex-1">
                        <h4 className="font-semibold">{service.name}</h4>
                        {service.description && (
                          <p className="text-sm text-muted-foreground">{service.description}</p>
                        )}
                        <div className="flex gap-4 mt-2 text-sm">
                          {service.sedan_price && (
                            <span className="text-muted-foreground">
                              {t("services.sedan")}: {formatPrice(service.sedan_price, currency)}
                            </span>
                          )}
                          {service.suv_price && (
                            <span className="text-muted-foreground">
                              {t("services.suv")}: {formatPrice(service.suv_price, currency)}
                            </span>
                          )}
                          {service.motorcycle_price && (
                            <span className="text-muted-foreground">
                              {t("services.motorcycle")}: {formatPrice(service.motorcycle_price, currency)}
                            </span>
                          )}
                          {service.truck_price && (
                            <span className="text-muted-foreground">
                              {t("services.truck")}: {formatPrice(service.truck_price, currency)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleEdit(service)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDelete(service.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {(!groupedServices[group.id] || groupedServices[group.id].length === 0) && (
                    <p className="text-center py-4 text-muted-foreground">
                      {t("services.noServicesInGroup")}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}

          {ungroupedServices.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>{t("services.ungrouped")}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {ungroupedServices.map((service) => (
                    <div
                      key={service.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent"
                    >
                      <div className="flex-1">
                        <h4 className="font-semibold">{service.name}</h4>
                        {service.description && (
                          <p className="text-sm text-muted-foreground">{service.description}</p>
                        )}
                        <div className="flex gap-4 mt-2 text-sm">
                          {service.sedan_price && (
                            <span className="text-muted-foreground">
                              {t("services.sedan")}: {formatPrice(service.sedan_price, currency)}
                            </span>
                          )}
                          {service.suv_price && (
                            <span className="text-muted-foreground">
                              {t("services.suv")}: {formatPrice(service.suv_price, currency)}
                            </span>
                          )}
                          {service.motorcycle_price && (
                            <span className="text-muted-foreground">
                              {t("services.motorcycle")}: {formatPrice(service.motorcycle_price, currency)}
                            </span>
                          )}
                          {service.truck_price && (
                            <span className="text-muted-foreground">
                              {t("services.truck")}: {formatPrice(service.truck_price, currency)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleEdit(service)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDelete(service.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {services.length === 0 && (
            <Card>
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground">
                  {t("services.noServices")}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <AlertDialog open={!!deletingGroup} onOpenChange={(open) => !open && setDeletingGroup(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("services.confirmDeleteGroup")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("services.confirmDeleteGroupDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteGroup}
              className="bg-destructive hover:bg-destructive/90"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("services.deleteGroup")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
