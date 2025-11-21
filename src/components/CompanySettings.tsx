import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Building2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { countries } from "@/lib/countries";
import { useOrganizationStore } from "@/stores/useOrganizationStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { toast } from "sonner";
import { currencyByCountry } from "@/lib/currency";

const companySchema = z.object({
  name: z.string().min(1, "Company name is required"),
  // code is read-only and not part of form submission
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  country: z.string().optional(),
  timezone: z.string().optional(),
  currency: z.string().optional(),
});

type CompanyFormData = z.infer<typeof companySchema>;

export default function CompanySettings() {
  const { t, i18n } = useTranslation();
  const { organization, loading, fetchOrganization, updateOrganization } = useOrganizationStore();
  const { organizationId } = useAuthStore();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<CompanyFormData>({
    resolver: zodResolver(companySchema),
  });

  useEffect(() => {
    if (organizationId) {
      fetchOrganization();
    }
  }, [organizationId, fetchOrganization]);

  useEffect(() => {
    if (organization) {
      reset({
        name: organization.name || "",
        // code is read-only and not part of form state
        email: organization.email || "",
        phone: organization.phone || "",
        address: organization.address || "",
        country: organization.country || "",
        timezone: organization.timezone || "",
        currency: organization.currency || "",
      });
    }
  }, [organization, reset]);

  // Logo upload will be implemented later when file storage is added to backend
  // For now, this is a placeholder
  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !organization) {
      toast.error("Please select a file and ensure organization is loaded");
      return;
    }

    // TODO: Implement file upload when backend storage is ready
    toast.info("Logo upload will be available soon");
  };

  const onSubmit = async (data: CompanyFormData) => {
    if (!organization?.id) {
      toast.error("Organization not found. Please ensure you are associated with an organization.");
      return;
    }

    try {
      setIsSubmitting(true);
      await updateOrganization(organization.id, {
        name: data.name,
        // code is read-only and should not be included in updates
        email: data.email || undefined,
        phone: data.phone || undefined,
        address: data.address || undefined,
        country: data.country || undefined,
        timezone: data.timezone || undefined,
        currency: data.currency || undefined,
      });
      toast.success("Company information updated successfully");
    } catch (error: any) {
      console.error("Error updating organization:", error);
      toast.error(
        error?.response?.data?.message || error?.message || "Failed to update company information"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading && !organization) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!organizationId) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">
            You are not associated with an organization.
          </p>
          <p className="text-sm text-muted-foreground">
            Please contact your administrator to assign you to an organization.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Logo Upload - Placeholder for future implementation */}
      <div className="flex items-start gap-6">
        <div className="flex-shrink-0">
          <div className="w-32 h-32 border-2 border-dashed border-border rounded-lg flex items-center justify-center bg-muted overflow-hidden">
            <Building2 className="h-12 w-12 text-muted-foreground" />
          </div>
        </div>
        <div className="flex-1">
          <Label htmlFor="logo">{t("settings.company.logo") || "Company Logo"}</Label>
          <div className="mt-2">
            <Input
              id="logo"
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              disabled
              className="cursor-not-allowed opacity-50"
            />
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {t("settings.company.logoUploadHelp") || "Logo upload will be available in a future update"}
          </p>
        </div>
      </div>

      {/* Basic Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="name">{t("settings.company.companyName") || "Company Name"} *</Label>
          <Input
            id="name"
            {...register("name")}
            className="mt-1"
          />
          {errors.name && (
            <p className="text-sm text-destructive mt-1">{errors.name.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="code">{t("settings.company.organizationCode") || "Organization Code"} *</Label>
          <Input
            id="code"
            value={organization?.code || ""}
            readOnly
            disabled
            className="mt-1 bg-gray-100 text-gray-500 cursor-not-allowed"
            placeholder="e.g., ORG-001"
          />
          <p className="text-sm text-muted-foreground mt-1">
            {t("settings.company.organizationCodeHelp") || "Organization code cannot be changed"}
          </p>
        </div>

        <div>
          <Label htmlFor="email">{t("settings.company.email") || "Email"}</Label>
          <Input
            id="email"
            type="email"
            {...register("email")}
            className="mt-1"
          />
          {errors.email && (
            <p className="text-sm text-destructive mt-1">{errors.email.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="phone">{t("settings.company.phone") || "Phone"}</Label>
          <Input
            id="phone"
            {...register("phone")}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="timezone">{t("settings.company.timezone") || "Timezone"}</Label>
          <Input
            id="timezone"
            {...register("timezone")}
            className="mt-1"
            placeholder={t("settings.company.timezonePlaceholder") || "e.g., Asia/Riyadh"}
          />
          <p className="text-sm text-muted-foreground mt-1">
            {t("settings.company.timezoneHelp") || "IANA timezone identifier (e.g., Asia/Riyadh, America/New_York)"}
          </p>
        </div>

        <div>
          <Label htmlFor="country">{t("settings.company.country")}</Label>
          <Controller
            name="country"
            control={control}
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value || ""}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder={t("settings.company.selectCountry")} />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.code} value={country.name}>
                      {i18n.language === 'ar' ? country.nameAr : country.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <p className="text-sm text-muted-foreground mt-1">
            {t("settings.company.countryHelp")}
          </p>
        </div>

        <div>
          <Label htmlFor="currency">{t("settings.company.currency") || "Currency"}</Label>
          <Controller
            name="currency"
            control={control}
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value || ""}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder={t("settings.company.selectCurrency") || "Select Currency"} />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(currencyByCountry)
                    .filter((curr, index, self) => 
                      index === self.findIndex(c => c.code === curr.code)
                    )
                    .map((curr) => (
                      <SelectItem key={curr.code} value={curr.code}>
                        {i18n.language === 'ar' ? `${curr.nameAr} (${curr.symbol})` : `${curr.name} (${curr.symbol})`}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            )}
          />
          <p className="text-sm text-muted-foreground mt-1">
            {t("settings.company.currencyHelp") || "Select the currency for your organization"}
          </p>
        </div>
      </div>

      <div>
        <Label htmlFor="address">{t("settings.company.address") || "Address"}</Label>
        <Textarea
          id="address"
          {...register("address")}
          rows={3}
          className="mt-1"
        />
      </div>

      {/* Note about additional fields */}
      <div className="border-t pt-6">
        <div className="bg-muted/50 p-4 rounded-lg">
          <p className="text-sm text-muted-foreground">
            <strong>{t("settings.company.note") || "Note"}:</strong> {t("settings.company.noteText") || "Additional fields like tax number, invoice settings, and logo upload will be available in a future update. Currently, the backend supports: name, code, email, phone, address, country, and timezone."}
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting || loading}>
          {(isSubmitting || loading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {t("settings.company.saveChanges") || "Save Changes"}
        </Button>
      </div>
    </form>
  );
}

