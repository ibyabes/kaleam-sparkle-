import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useCustomers, useCreateCustomer, useUpdateCustomer, useDeleteCustomer } from "@/hooks/useCustomers";
import { useVehicles } from "@/hooks/useVehicles";
import { useWorkOrders } from "@/hooks/useWorkOrders";
import { Customer, CreateCustomerDto, UpdateCustomerDto } from "@/types";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CustomerLoyaltyTab } from "@/components/CustomerLoyaltyTab";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  Search,
  Loader2,
  User,
  Phone,
  Mail,
  MapPin,
  Edit,
  Trash2,
  Car,
  ClipboardList,
  Gift,
} from "lucide-react";

interface CustomerWithStats extends Customer {
  vehicleCount: number;
  workOrderCount: number;
}

export default function Customers() {
  const { t } = useTranslation();

  const { data: customers = [], isLoading: loading } = useCustomers();
  const { data: allWorkOrders = [] } = useWorkOrders();
  const createMutation = useCreateCustomer();
  const updateMutation = useUpdateCustomer();
  const deleteMutation = useDeleteCustomer();

  // Fetch vehicles for each customer individually (we'll compute counts from workOrders for now)
  // TODO: Add backend endpoint to get all vehicles or counts per customer

  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Compute stats for each customer
  // Vehicle count: count unique vehicles from work orders
  // Work order count: count work orders per customer
  const customersWithStats = useMemo<CustomerWithStats[]>(() => {
    return customers.map((customer) => {
      const customerWorkOrders = allWorkOrders.filter((wo) => wo.customerId === customer.id);
      const uniqueVehicleIds = new Set(customerWorkOrders.map((wo) => wo.vehicleId));
      return {
        ...customer,
        vehicleCount: uniqueVehicleIds.size, // Approximate count from work orders
        workOrderCount: customerWorkOrders.length,
      };
    });
  }, [customers, allWorkOrders]);

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.phone.trim()) {
      errors.phone = t("customers.form.phoneRequired");
    } else if (!/^[0-9+\s()-]+$/.test(formData.phone)) {
      errors.phone = t("customers.form.phoneInvalid");
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = t("customers.form.emailInvalid");
    }

    if (formData.name && formData.name.length > 100) {
      errors.name = t("customers.form.nameTooLong");
    }

    if (formData.address && formData.address.length > 500) {
      errors.address = t("customers.form.addressTooLong");
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleOpenDialog = (customer?: Customer) => {
    if (customer) {
      setSelectedCustomer(customer);
      setFormData({
        name: customer.fullName || "",
        phone: customer.phone,
        email: customer.email || "",
        address: customer.address || "",
      });
    } else {
      setSelectedCustomer(null);
      setFormData({ name: "", phone: "", email: "", address: "" });
    }
    setFormErrors({});
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      const customerData: CreateCustomerDto | UpdateCustomerDto = {
        fullName: formData.name.trim() || undefined,
        phone: formData.phone.trim(),
        email: formData.email.trim() || undefined,
        address: formData.address.trim() || undefined,
      };

      if (selectedCustomer) {
        await updateMutation.mutateAsync({
          id: selectedCustomer.id,
          data: customerData as UpdateCustomerDto,
        });
        toast.success(t("customers.updateSuccess"));
      } else {
        await createMutation.mutateAsync(customerData as CreateCustomerDto);
        toast.success(t("customers.createSuccess"));
      }

      setIsDialogOpen(false);
      setFormData({ name: "", phone: "", email: "", address: "" });
      setSelectedCustomer(null);
    } catch (error: any) {
      console.error("Error saving customer:", error);
      toast.error(
        error?.response?.data?.message || error?.message || t("customers.saveError")
      );
    }
  };

  const handleDelete = async () => {
    if (!selectedCustomer) return;

    try {
      await deleteMutation.mutateAsync(selectedCustomer.id);
      toast.success(t("customers.deleteSuccess"));
      setIsDeleteDialogOpen(false);
      setSelectedCustomer(null);
    } catch (error: any) {
      console.error("Error deleting customer:", error);
      toast.error(
        error?.response?.data?.message || error?.message || t("customers.deleteError")
      );
    }
  };

  const filteredCustomers = useMemo(() => {
    return customersWithStats.filter((customer) => {
      const searchLower = searchQuery.toLowerCase();
      return (
        customer.fullName?.toLowerCase().includes(searchLower) ||
        customer.phone.toLowerCase().includes(searchLower) ||
        customer.email?.toLowerCase().includes(searchLower) ||
        customer.address?.toLowerCase().includes(searchLower)
      );
    });
  }, [customersWithStats, searchQuery]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">{t("customers.title")}</h1>
            <p className="text-muted-foreground">{t("customers.subtitle")}</p>
          </div>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            {t("customers.addNew")}
          </Button>
        </div>

        {/* Search */}
        <Card className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("customers.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </Card>

        {/* Customers List */}
        {filteredCustomers.length === 0 ? (
          <Card className="p-12 text-center">
            <User className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-20" />
            <p className="text-muted-foreground">
              {searchQuery ? t("customers.noResults") : t("customers.empty")}
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCustomers.map((customer) => (
              <Card key={customer.id} className="p-6 hover:shadow-md transition-shadow">
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold">
                          {customer.fullName || t("customers.noName")}
                        </h3>
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {customer.phone}
                        </p>
                      </div>
                    </div>
                  </div>

                  {customer.email && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      <span className="truncate">{customer.email}</span>
                    </div>
                  )}

                  {customer.address && (
                    <div className="flex items-start gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4 mt-0.5" />
                      <span className="line-clamp-2">{customer.address}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-2 border-t">
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <Car className="h-3 w-3" />
                      {customer.vehicleCount || 0}
                    </Badge>
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <ClipboardList className="h-3 w-3" />
                      {customer.workOrderCount || 0}
                    </Badge>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedCustomer(customer);
                        setIsViewDialogOpen(true);
                      }}
                    >
                      <Gift className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleOpenDialog(customer)}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      {t("common.edit")}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedCustomer(customer);
                        setIsDeleteDialogOpen(true);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedCustomer ? t("customers.editTitle") : t("customers.addTitle")}
            </DialogTitle>
            <DialogDescription>
              {t("customers.formDescription")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">{t("customers.form.name")}</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder={t("customers.form.namePlaceholder")}
              />
              {formErrors.name && (
                <p className="text-sm text-destructive">{formErrors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">{t("customers.form.phone")} *</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                placeholder={t("customers.form.phonePlaceholder")}
              />
              {formErrors.phone && (
                <p className="text-sm text-destructive">{formErrors.phone}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">{t("customers.form.email")}</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder={t("customers.form.emailPlaceholder")}
              />
              {formErrors.email && (
                <p className="text-sm text-destructive">{formErrors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">{t("customers.form.address")}</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) =>
                  setFormData({ ...formData, address: e.target.value })
                }
                placeholder={t("customers.form.addressPlaceholder")}
              />
              {formErrors.address && (
                <p className="text-sm text-destructive">{formErrors.address}</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {t("common.cancel")}
            </Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("customers.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("customers.deleteDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              {t("common.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* View Customer Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              {selectedCustomer?.name || t("customers.noName")}
            </DialogTitle>
            <DialogDescription>
              {t("customers.viewDescription")}
            </DialogDescription>
          </DialogHeader>
          
          {selectedCustomer && (
            <Tabs defaultValue="info" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="info">
                  <User className="h-4 w-4 mr-2" />
                  {t("customers.basicInfo")}
                </TabsTrigger>
                <TabsTrigger value="loyalty">
                  <Gift className="h-4 w-4 mr-2" />
                  {t("loyaltyCards.title")}
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="info" className="space-y-4">
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label>{t("customers.name")}</Label>
                    <div className="p-3 border rounded-md bg-muted/30">
                      {selectedCustomer.fullName || "-"}
                    </div>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label>{t("customers.phone")}</Label>
                    <div className="p-3 border rounded-md bg-muted/30 flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      {selectedCustomer.phone}
                    </div>
                  </div>
                  
                  {selectedCustomer.email && (
                    <div className="grid gap-2">
                      <Label>{t("customers.email")}</Label>
                      <div className="p-3 border rounded-md bg-muted/30 flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        {selectedCustomer.email}
                      </div>
                    </div>
                  )}
                  
                  {selectedCustomer.address && (
                    <div className="grid gap-2">
                      <Label>{t("customers.address")}</Label>
                      <div className="p-3 border rounded-md bg-muted/30 flex items-start gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                        {selectedCustomer.address}
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="loyalty">
                <CustomerLoyaltyTab customerId={selectedCustomer.id} />
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
