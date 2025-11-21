import { useTranslation } from "react-i18next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Building2, Wrench, Package, Users, CreditCard, Wallet, Gift } from "lucide-react";
import CompanySettings from "@/components/CompanySettings";
import ServicesManagement from "@/components/ServicesManagement";
import EmployeeManagement from "@/components/EmployeeManagement";
import PackagesManagement from "@/components/PackagesManagement";
import SubscriptionManagement from "@/components/SubscriptionManagement";
import PaymentMethodSettings from "@/components/PaymentMethodSettings";
import LoyaltyCardsManagement from "@/components/LoyaltyCardsManagement";

const Settings = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-6">
        <Tabs defaultValue="company" className="w-full">
          <TabsList className="grid w-full grid-cols-3 lg:grid-cols-7 gap-2 h-auto p-2 bg-muted/50 mb-6">
            <TabsTrigger 
              value="company" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-xl py-3"
            >
              <Building2 className="h-4 w-4" />
              <span className="hidden sm:inline">{t("settings.company.title")}</span>
            </TabsTrigger>
            <TabsTrigger 
              value="services" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-xl py-3"
            >
              <Wrench className="h-4 w-4" />
              <span className="hidden sm:inline">{t("settings.services.title")}</span>
            </TabsTrigger>
            <TabsTrigger 
              value="packages" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-xl py-3"
            >
              <Package className="h-4 w-4" />
              <span className="hidden sm:inline">{t("settings.packages.title")}</span>
            </TabsTrigger>
            <TabsTrigger 
              value="employees" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-xl py-3"
            >
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">{t("settings.employees.title")}</span>
            </TabsTrigger>
            <TabsTrigger 
              value="payments" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-xl py-3"
            >
              <Wallet className="h-4 w-4" />
              <span className="hidden sm:inline">{t("settings.paymentMethods")}</span>
            </TabsTrigger>
            <TabsTrigger 
              value="subscription" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-xl py-3"
            >
              <CreditCard className="h-4 w-4" />
              <span className="hidden sm:inline">{t("settings.subscription.title")}</span>
            </TabsTrigger>
            <TabsTrigger 
              value="loyalty" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-xl py-3"
            >
              <Gift className="h-4 w-4" />
              <span className="hidden sm:inline">{t("settings.loyaltyCards")}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="company" className="space-y-4">
            <CompanySettings />
          </TabsContent>

          <TabsContent value="services" className="space-y-4">
            <ServicesManagement />
          </TabsContent>

          <TabsContent value="packages" className="space-y-4">
            <PackagesManagement />
          </TabsContent>

          <TabsContent value="employees" className="space-y-4">
            <EmployeeManagement />
          </TabsContent>

          <TabsContent value="payments" className="space-y-4">
            <PaymentMethodSettings />
          </TabsContent>

          <TabsContent value="subscription" className="space-y-4">
            <SubscriptionManagement />
          </TabsContent>

          <TabsContent value="loyalty" className="space-y-4">
            <LoyaltyCardsManagement />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Settings;
