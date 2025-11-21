import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCreateCustomer } from "@/hooks/useCustomers";
import { useOrganizationStore } from "@/stores/useOrganizationStore";
import { useServices } from "@/hooks/useServices";
import { useUsers } from "@/hooks/useUsers";
import { useCreateWorkOrder } from "@/hooks/useWorkOrders";
import { vehiclesApi } from "@/api/vehiclesApi";
import { storageApi, StorageBucket } from "@/api/storageApi";
import { workOrdersApi } from "@/api/workOrdersApi";
import { toast } from "sonner";
import {
  Search,
  Car,
  Truck,
  Bike,
  Loader2,
  CheckCircle2,
  Gift,
} from "lucide-react";
import Stepper from "@/components/Stepper";
import VehicleTypeCard from "@/components/VehicleTypeCard";
import PhotoCapture from "@/components/PhotoCapture";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useCurrency } from "@/hooks/useCurrency";
import { formatPrice } from "@/lib/currency";
import { PhoneInput } from "react-international-phone";
import "react-international-phone/style.css";
import { getCountryCodeFromValue } from "@/lib/countries";
import { ToastAction } from "@/components/ui/toast";
import { parsePhoneNumber, isValidPhoneNumber } from "libphonenumber-js";
import { WorkOrderLoyaltyCards } from "@/components/WorkOrderLoyaltyCards";
import { UserRole } from "@/types";

type VehicleType = "sedan" | "suv" | "motorcycle" | "truck";

interface Customer {
  id: string;
  name: string | null;
  phone: string;
  email: string | null;
  address: string | null;
}

interface Service {
  id: string;
  name: string;
  name_ar: string | null;
  sedan_price: number | null;
  suv_price: number | null;
  motorcycle_price: number | null;
  truck_price: number | null;
  estimated_time: number | null;
}

interface Technician {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
}

export default function WorkOrderCreate() {
  const navigate = useNavigate();
  const { toast: toastFn } = useToast();
  const { organizationId } = useAuthStore();
  const { organization } = useOrganizationStore();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();
  const createCustomerMutation = useCreateCustomer();
  const createWorkOrderMutation = useCreateWorkOrder();
  const { data: servicesData } = useServices(organizationId || undefined);
  const { data: usersData } = useUsers(organizationId || undefined);

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);

  // Step 1: Customer
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [defaultCountry, setDefaultCountry] = useState<string>("sa");
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerEmail, setNewCustomerEmail] = useState("");
  const [showNewCustomerForm, setShowNewCustomerForm] = useState(false);

  // Step 2: Service
  const [services, setServices] = useState<Service[]>([]);
  const [selectedService, setSelectedService] = useState<Service | null>(null);

  // Step 3: Vehicle
  const [vehicleType, setVehicleType] = useState<VehicleType | null>(null);
  const [plateNumber, setPlateNumber] = useState("");
  const [vehiclePhoto, setVehiclePhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  // Step 4: Technician
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [selectedTechnician, setSelectedTechnician] = useState<Technician | null>(null);

  // Step 5: Notes
  const [notes, setNotes] = useState("");

  // Loyalty Cards
  const [loyaltyCards, setLoyaltyCards] = useState<any[]>([]);
  const [selectedLoyaltyCard, setSelectedLoyaltyCard] = useState<string | null>(null);
  const [useFreeService, setUseFreeService] = useState(false);

  const steps = [
    { title: t("workOrder.stepTitles.customer") },
    { title: t("workOrder.stepTitles.service") },
    { title: t("workOrder.stepTitles.vehicle") },
    { title: t("workOrder.stepTitles.technician") },
    { title: t("workOrder.stepTitles.review") },
  ];

  const vehicleTypes = [
    { type: "sedan" as VehicleType, icon: Car, label: t("workOrder.vehicleTypes.sedan") },
    { type: "suv" as VehicleType, icon: Truck, label: t("workOrder.vehicleTypes.suv") },
    { type: "motorcycle" as VehicleType, icon: Bike, label: t("workOrder.vehicleTypes.motorcycle") },
    { type: "truck" as VehicleType, icon: Truck, label: t("workOrder.vehicleTypes.truck") },
  ];

  // Load default country from organization settings or localStorage
  useEffect(() => {
    const loadDefaultCountry = async () => {
      try {
        // Get organization data from store
        if (organization?.country) {
          // Use the unified function to get country code
          const countryCode = getCountryCodeFromValue(organization.country);
          if (countryCode) {
            setDefaultCountry(countryCode);
            localStorage.setItem("preferred_country_code", countryCode);
            return;
          }
        }

        // Fallback to localStorage
        const savedCountry = localStorage.getItem("preferred_country_code");
        if (savedCountry) {
          setDefaultCountry(savedCountry);
        }
      } catch (error) {
        console.error("Error loading default country:", error);
        // Use localStorage as final fallback
        const savedCountry = localStorage.getItem("preferred_country_code");
        if (savedCountry) {
          setDefaultCountry(savedCountry);
        }
      }
    };

    if (organization) {
      loadDefaultCountry();
    }
  }, [organization]);

  const techniciansList = useMemo(() => {
    if (!usersData || usersData.length === 0) {
      return [];
    }

    return usersData
      .filter((u) => u.isActive && (u.role === UserRole.TECHNICIAN || u.roleEnum === UserRole.TECHNICIAN))
      .map((u) => ({
        id: u.id,
        full_name: u.fullName,
        avatar_url: null,
      }));
  }, [usersData]);

  const loadTechnicians = useCallback(async () => {
    try {
      if (!organizationId) {
        console.error("OrganizationId is missing, cannot load technicians");
        toast.error("Organization not found. Please ensure you are logged in.");
        setTechnicians([]);
        return;
      }

      if (techniciansList.length > 0) {
        setTechnicians(techniciansList);
        console.log("Technicians loaded successfully:", techniciansList.length, "technicians");
      } else {
        console.warn("No technicians found. usersData:", usersData);
        setTechnicians([]);
        if (usersData && usersData.length > 0) {
          toast.info("No technicians found. Please add technicians in Settings → Employees.");
        }
      }
    } catch (error: any) {
      console.error("Error loading technicians:", error);
      toast.error(error?.message || t("common.error"));
      setTechnicians([]);
    }
  }, [organizationId, techniciansList, usersData, t]);

  useEffect(() => {
    if (step === 4 && organizationId) {
      loadTechnicians();
    }
  }, [step, organizationId, loadTechnicians]);

  const searchCustomer = async () => {
    // Validate phone number
    if (!phoneNumber.trim()) {
      setPhoneError(t("workOrder.enterPhone"));
      toast.error(t("workOrder.enterPhone"));
      return;
    }

    // Validate phone number format
    try {
      const isValid = isValidPhoneNumber(phoneNumber);
      if (!isValid) {
        setPhoneError(t("workOrder.invalidPhone"));
        toast.error(t("workOrder.invalidPhone"));
        return;
      }
      setPhoneError(null);
    } catch (error) {
      setPhoneError(t("workOrder.invalidPhone"));
      toast.error(t("workOrder.invalidPhone"));
      return;
    }

    setSearching(true);
    try {
      // Search customers by phone number using the NestJS API
      const { customersApi } = await import("@/api/customersApi");
      const customers = await customersApi.getAll();
      const foundCustomer = customers.find(
        (c) => c.phone.trim() === phoneNumber.trim()
      );

      if (foundCustomer) {
        setCustomer({
          id: foundCustomer.id,
          name: foundCustomer.fullName,
          phone: foundCustomer.phone,
          email: foundCustomer.email || null,
          address: foundCustomer.address || null,
        });
        setShowNewCustomerForm(false);
        // Load loyalty cards for the customer
        await loadCustomerLoyaltyCards(foundCustomer.id);
        toast.success(t("workOrder.customerFound"));
      } else {
        setCustomer(null);
        setShowNewCustomerForm(true);
        toast.info(t("workOrder.customerNotFound"), {
          description: t("workOrder.createNewCustomer"),
        });
      }
    } catch (error: any) {
      console.error("Error searching customer:", error);
      const errorMessage = error?.response?.data?.message || error?.message || t("common.error");
      toast.error(errorMessage);
    } finally {
      setSearching(false);
    }
  };

  const createCustomer = async () => {
    if (!newCustomerName.trim()) {
      toast.error(t("workOrder.customerName") + " required");
      return;
    }

    if (!organizationId) {
      toast.error("Organization not found. Please ensure you are associated with an organization.");
      return;
    }

    setLoading(true);
    try {
      const newCustomer = await createCustomerMutation.mutateAsync({
        fullName: newCustomerName.trim(),
        phone: phoneNumber.trim(),
        email: newCustomerEmail.trim() || undefined,
      });

      setCustomer({
        id: newCustomer.id,
        name: newCustomer.fullName,
        phone: newCustomer.phone,
        email: newCustomer.email || null,
        address: newCustomer.address || null,
      });
      setShowNewCustomerForm(false);
      // Load loyalty cards for the new customer
      await loadCustomerLoyaltyCards(newCustomer.id);
      toast.success(t("workOrder.customerCreated"));
    } catch (error: any) {
      console.error("Error creating customer:", error);
      const errorMessage = error?.response?.data?.message || error?.message || t("common.error");
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomerLoyaltyCards = async (customerId: string) => {
    try {
      if (!organizationId) return;

      const { loyaltyApi } = await import("@/api/loyaltyApi");
      const cards = await loyaltyApi.getCustomerCards(customerId);
      const activeCards = cards.filter((card) => card.status === "active");
      setLoyaltyCards(activeCards || []);
    } catch (error) {
      console.error("Error loading loyalty cards:", error);
      // Set empty array on error to prevent UI issues
      setLoyaltyCards([]);
    }
  };

  const loadServices = async () => {
    try {
      if (!organizationId) {
        console.error("OrganizationId is missing, cannot load services");
        toast.error("Organization not found. Please ensure you are logged in.");
        setServices([]);
        return;
      }

      if (servicesData && servicesData.length > 0) {
        // Filter active services and map to expected format
        const activeServices = servicesData
          .filter((s) => s.isActive)
          .map((s) => ({
            id: s.id,
            name: s.name,
            name_ar: s.nameAr || null,
            sedan_price: s.basePrice,
            suv_price: s.suvPrice || null,
            motorcycle_price: s.motorcyclePrice || null,
            truck_price: s.truckPrice || null,
            estimated_time: s.estimatedMinutes || null,
          }));
        setServices(activeServices);
        console.log("Services loaded successfully:", activeServices.length, "services");
      } else {
        console.warn("No services data available. servicesData:", servicesData);
        setServices([]);
        toast.info("No services found. Please add services in Settings → Services.");
      }
    } catch (error: any) {
      console.error("Error loading services:", error);
      toast.error(error?.message || t("common.error"));
      setServices([]);
    }
  };

  const handlePhotoChange = (file: File) => {
    setVehiclePhoto(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleNext = async () => {
    if (step === 1) {
      if (!customer) {
        toast.error(t("workOrder.selectCustomer"));
        return;
      }
      await loadServices();
    } else if (step === 2) {
      if (!selectedService) {
        toast.error(t("workOrder.selectService"));
        return;
      }
    } else if (step === 3) {
      if (!vehicleType || !plateNumber.trim()) {
        toast.error(t("workOrder.enterVehicleDetails"));
        return;
      }
    } else if (step === 4) {
      if (!selectedTechnician) {
        toast.error(t("workOrder.selectTechnician"));
        return;
      }
    }

    setStep(step + 1);
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleSubmit = async () => {
    if (!organizationId) {
      toast.error("Organization not found. Please ensure you are associated with an organization.");
      return;
    }

    if (!customer || !selectedService || !vehicleType || !selectedTechnician) {
      toast.error("Please complete all required fields.");
      return;
    }

    setLoading(true);
    
    try {
      // Step 1: Upload vehicle photo if provided
      let photoUrl: string | null = null;
      if (vehiclePhoto) {
        try {
          const uploadResult = await storageApi.uploadFile(StorageBucket.VEHICLE_PHOTOS, vehiclePhoto);
          photoUrl = uploadResult.url;
        } catch (uploadError: any) {
          console.error("Error uploading vehicle photo:", uploadError);
          toast.warning("Failed to upload vehicle photo, but continuing with work order creation.");
        }
      }

      // Step 2: Create vehicle
      const vehicle = await vehiclesApi.create(customer.id, {
        make: "Unknown", // TODO: Add make field to form
        model: "Unknown", // TODO: Add model field to form
        plateNumber: plateNumber.trim() || undefined,
        vehicleType: vehicleType as any, // Convert to VehicleType enum
        photoUrl: photoUrl || undefined,
      });

      // Step 3: Create work order (backend will auto-generate work order number)
      const workOrder = await createWorkOrderMutation.mutateAsync({
        customerId: customer.id,
        vehicleId: vehicle.id,
        technicianId: selectedTechnician.id,
        description: notes.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      // Step 3.5: Add service to work order
      if (selectedService && workOrder.id) {
        try {
          await workOrdersApi.addService(workOrder.id, {
            serviceId: selectedService.id,
            vehicleType: vehicleType as any, // Convert to VehicleType enum
          });
        } catch (serviceError: any) {
          console.error("Error adding service to work order:", serviceError);
          toast.warning("Failed to add service to work order, but work order was created successfully.");
        }
      }

      // Step 4: Upload work order photo if provided (after work order is created to get work order number)
      if (vehiclePhoto && workOrder.id && workOrder.workOrderNumber) {
        try {
          // Generate unique filename: WO-{workOrderNumber}-{date}-{sequence}.{ext}
          const fileExt = vehiclePhoto.name.split('.').pop() || 'jpg';
          const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
          const sequence = Date.now();
          const sanitizedWoNumber = workOrder.workOrderNumber.replace(/[^a-zA-Z0-9-]/g, '-');
          const filename = `${sanitizedWoNumber}-${dateStr}-${sequence}.${fileExt}`;
          
          const uploadResult = await storageApi.uploadFile(
            StorageBucket.WORK_ORDER_PHOTOS,
            vehiclePhoto,
            filename
          );
          
          // Update work order with photo URL
          await workOrdersApi.update(workOrder.id, {
            photoUrl: uploadResult.url,
          });
        } catch (uploadError: any) {
          console.error("Error uploading work order photo:", uploadError);
          toast.warning("Failed to upload work order photo, but work order was created successfully.");
        }
      }

      // TODO: Handle loyalty card integration when loyalty API is migrated
      // if (selectedLoyaltyCard && workOrder.id) {
      //   // Call loyalty API to use card
      // }

      const orderNumber = workOrder.workOrderNumber || `#${workOrder.id.substring(0, 8)}`;
      
      toast.success(t("workOrder.workOrderCreatedWithNumber", { number: orderNumber }), {
        action: {
          label: t("workOrder.viewOrder"),
          onClick: () => navigate(`/work-orders/${workOrder.id}`),
        },
      });

      navigate("/work-orders");
    } catch (error: any) {
      console.error('Work order creation error:', error);
      const errorMessage = error?.response?.data?.message || error?.message || t("workOrder.createError");
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const getServicePrice = () => {
    if (!selectedService || !vehicleType) return 0;
    // If using free service from loyalty card, return 0
    if (useFreeService && selectedLoyaltyCard) return 0;
    return selectedService[`${vehicleType}_price`] || 0;
  };

  const getServiceName = () => {
    if (!selectedService) return "";
    return i18n.language === "ar" && selectedService.name_ar
      ? selectedService.name_ar
      : selectedService.name;
  };

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-6 max-w-4xl">
        {/* Stepper */}
        <Stepper steps={steps} currentStep={step} className="mb-8" />

        {/* Step Content */}
        <Card className="p-6 md:p-8">
          {/* Step 1: Customer */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-2">
                  {t("workOrder.step1.title")}
                </h2>
                <p className="text-muted-foreground">
                  {t("workOrder.step1.subtitle")}
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>{t("workOrder.customerPhone")}</Label>
                  <div className="flex gap-2">
                    <PhoneInput
                      key={defaultCountry}
                      defaultCountry={defaultCountry}
                      value={phoneNumber}
                      onChange={(phone, meta) => {
                        setPhoneNumber(phone);
                        setPhoneError(null); // Clear error on change
                        // Save selected country to localStorage when user changes it
                        if (meta.country?.iso2) {
                          localStorage.setItem("preferred_country_code", meta.country.iso2);
                        }
                      }}
                      countrySelectorStyleProps={{
                        buttonClassName: "border-input hover:bg-accent"
                      }}
                      inputProps={{
                        className: `flex h-10 w-full rounded-md border ${phoneError ? 'border-destructive' : 'border-input'} bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50`,
                        onKeyDown: (e: React.KeyboardEvent) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            searchCustomer();
                          }
                        }
                      }}
                    />
                    <Button onClick={searchCustomer} disabled={searching}>
                      {searching ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  {phoneError && (
                    <p className="text-sm text-destructive">{phoneError}</p>
                  )}
                </div>

                {customer && (
                  <Card className="p-4 bg-primary/5 border-primary">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback className="bg-primary text-primary-foreground">
                          {customer.name?.charAt(0) || "?"}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{customer.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {customer.phone}
                        </p>
                      </div>
                    </div>
                  </Card>
                )}

                {showNewCustomerForm && (
                  <div className="space-y-4 p-4 border rounded-2xl">
                    <h3 className="font-semibold">{t("workOrder.newCustomer")}</h3>
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <Label>{t("workOrder.customerName")} *</Label>
                        <Input
                          value={newCustomerName}
                          onChange={(e) => setNewCustomerName(e.target.value)}
                          placeholder={t("common.name")}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>{t("workOrder.customerEmail")}</Label>
                        <Input
                          type="email"
                          value={newCustomerEmail}
                          onChange={(e) => setNewCustomerEmail(e.target.value)}
                          placeholder={t("common.email")}
                        />
                      </div>
                      <Button
                        onClick={createCustomer}
                        disabled={loading}
                        className="w-full"
                      >
                        {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                        {t("common.create")}
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Navigation Button */}
              {customer && (
                <div className="flex justify-end pt-4 border-t">
                  <Button onClick={handleNext} className="min-w-[150px]">
                    {t("common.next")}
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Service */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-2">
                  {t("workOrder.step2.title")}
                </h2>
                <p className="text-muted-foreground">
                  {t("workOrder.step2.subtitle")}
                </p>
              </div>

              {services.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground mb-4">
                    {t("workOrder.noServices") || "No services available"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("workOrder.addServicesInSettings") || "Please add services in Settings → Services"}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {services.map((service) => (
                    <Card
                      key={service.id}
                      className={`p-4 cursor-pointer transition-all hover:shadow-md ${
                        selectedService?.id === service.id
                          ? "ring-2 ring-primary bg-primary/5"
                          : ""
                      }`}
                      onClick={() => setSelectedService(service)}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-semibold">
                            {i18n.language === "ar" && service.name_ar
                              ? service.name_ar
                              : service.name}
                          </p>
                          {service.estimated_time && (
                            <p className="text-sm text-muted-foreground">
                              ~{service.estimated_time} {t("common.minutes")}
                            </p>
                          )}
                        </div>
                        {selectedService?.id === service.id && (
                          <CheckCircle2 className="h-5 w-5 text-primary" />
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                <Button variant="outline" onClick={handleBack} className="flex-1">
                  {t("common.back")}
                </Button>
                <Button onClick={handleNext} className="flex-1" disabled={!selectedService}>
                  {t("common.next")}
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Vehicle */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-2">
                  {t("workOrder.step3.title")}
                </h2>
                <p className="text-muted-foreground">
                  {t("workOrder.step3.subtitle")}
                </p>
              </div>

              <div className="space-y-6">
                {/* Vehicle Type Selection */}
                <div className="space-y-3">
                  <Label>{t("workOrder.vehicleType")}</Label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {vehicleTypes.map((vType) => {
                      const price = selectedService ? selectedService[`${vType.type}_price`] : null;
                      return (
                        <VehicleTypeCard
                          key={vType.type}
                          icon={vType.icon}
                          label={vType.label}
                          price={price ? formatPrice(price, currency) : undefined}
                          isSelected={vehicleType === vType.type}
                          onClick={() => setVehicleType(vType.type)}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Loyalty Cards Section */}
                {loyaltyCards.length > 0 && vehicleType && (
                  <div className="pt-4 border-t">
                    <WorkOrderLoyaltyCards
                      cards={loyaltyCards}
                      selectedCardId={selectedLoyaltyCard}
                      useFreeService={useFreeService}
                      onSelectCard={setSelectedLoyaltyCard}
                      onToggleFreeService={setUseFreeService}
                    />
                  </div>
                )}

                {/* Plate Number */}
                <div className="space-y-2">
                  <Label>{t("workOrder.plateNumber")}</Label>
                  <Input
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                    placeholder="ABC 1234"
                    className="text-center text-lg font-mono"
                  />
                </div>

                {/* Photo Capture */}
                <div className="space-y-2">
                  <Label>{t("workOrder.vehiclePhoto")}</Label>
                  <PhotoCapture
                    onPhotoCapture={handlePhotoChange}
                    preview={photoPreview}
                    onRemove={() => {
                      setVehiclePhoto(null);
                      setPhotoPreview(null);
                    }}
                    label={t("workOrder.takePhoto")}
                  />
                </div>
              </div>

              {/* Navigation Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                <Button variant="outline" onClick={handleBack} className="flex-1">
                  {t("common.back")}
                </Button>
                <Button onClick={handleNext} className="flex-1">
                  {t("common.next")}
                </Button>
              </div>
            </div>
          )}

          {/* Step 4: Technician */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-2">
                  {t("workOrder.step4.title")}
                </h2>
                <p className="text-muted-foreground">
                  {t("workOrder.step4.subtitle")}
                </p>
              </div>

              {technicians.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground mb-4">
                    {t("workOrder.noTechnicians") || "No technicians available"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("workOrder.addTechniciansInSettings") || "Please add technicians in Settings → Employees"}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {technicians.map((tech) => (
                    <Card
                      key={tech.id}
                      className={`p-4 cursor-pointer transition-all hover:shadow-md ${
                        selectedTechnician?.id === tech.id
                          ? "ring-2 ring-primary bg-primary/5"
                          : ""
                      }`}
                      onClick={() => setSelectedTechnician(tech)}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback className="bg-primary text-primary-foreground">
                            {tech.full_name?.charAt(0) || "T"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="font-semibold">{tech.full_name || "Technician"}</p>
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-success" />
                            <p className="text-sm text-muted-foreground">
                              {t("workOrder.available")}
                            </p>
                          </div>
                        </div>
                        {selectedTechnician?.id === tech.id && (
                          <CheckCircle2 className="h-5 w-5 text-primary" />
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                <Button variant="outline" onClick={handleBack} className="flex-1">
                  {t("common.back")}
                </Button>
                <Button onClick={handleNext} className="flex-1" disabled={!selectedTechnician}>
                  {t("common.next")}
                </Button>
              </div>
            </div>
          )}

          {/* Step 5: Review */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-2">
                  {t("workOrder.step5.title")}
                </h2>
                <p className="text-muted-foreground">
                  {t("workOrder.step5.subtitle")}
                </p>
              </div>

              <div className="space-y-4">
                {/* Summary Cards */}
                <Card className="p-4 bg-muted/50">
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("workOrder.customer")}</span>
                      <span className="font-semibold">{customer?.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("workOrder.service")}</span>
                      <span className="font-semibold">{getServiceName()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("workOrder.vehicle")}</span>
                      <span className="font-semibold">
                        {vehicleType?.toUpperCase()} - {plateNumber}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("workOrder.technician")}</span>
                      <span className="font-semibold">{selectedTechnician?.full_name}</span>
                    </div>
                    
                    {/* Loyalty Card Info */}
                    {selectedLoyaltyCard && (
                      <>
                        <div className="pt-2 border-t" />
                        <div className="flex items-center gap-2 text-primary">
                          <Gift className="h-4 w-4" />
                          <span className="font-medium">{t("workOrder.loyaltyCards.usingCard")}</span>
                        </div>
                        {useFreeService && (
                          <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                            <CheckCircle2 className="h-4 w-4" />
                            <span className="text-sm font-medium">
                              {t("workOrder.loyaltyCards.freeServiceApplied")}
                            </span>
                          </div>
                        )}
                      </>
                    )}

                    <div className="pt-3 border-t">
                      <div className="flex justify-between text-lg">
                        <span className="font-semibold">{t("workOrder.totalAmount")}</span>
                        <span className={`font-bold ${useFreeService ? 'text-green-600' : 'text-primary'}`}>
                          {useFreeService ? (
                            <span className="flex items-center gap-2">
                              <span className="line-through text-muted-foreground text-base">
                                {formatPrice(selectedService?.[`${vehicleType}_price`] || 0, currency)}
                              </span>
                              {t("common.free")}
                            </span>
                          ) : (
                            formatPrice(getServicePrice(), currency)
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Notes */}
                <div className="space-y-2">
                  <Label>{t("workOrder.notes")}</Label>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t("workOrder.addNotes")}
                    rows={4}
                  />
                </div>
              </div>

              {/* Navigation Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                <Button variant="outline" onClick={handleBack} className="flex-1">
                  {t("common.back")}
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-1"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  {t("workOrder.createWorkOrder")}
                </Button>
              </div>
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}
