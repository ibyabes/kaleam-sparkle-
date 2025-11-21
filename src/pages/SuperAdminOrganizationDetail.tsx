import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSuperAdminAuthStore } from "@/stores/useSuperAdminAuthStore";
import { superAdminApi, OrganizationDetail, OrganizationUser, OrganizationFeature } from "@/api/superAdminApi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Loader2, ArrowLeft, Users, ClipboardList, FileText, CreditCard, Gift, Wrench, Settings } from "lucide-react";
import { toast } from "sonner";

export default function SuperAdminOrganizationDetail() {
  const { id } = useParams<{ id: string }>();
  const { token, loadFromStorage } = useSuperAdminAuthStore();
  const navigate = useNavigate();
  const [organization, setOrganization] = useState<OrganizationDetail | null>(null);
  const [users, setUsers] = useState<OrganizationUser[]>([]);
  const [features, setFeatures] = useState<OrganizationFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [featuresLoading, setFeaturesLoading] = useState(false);

  useEffect(() => {
    loadFromStorage();
    if (!token) {
      navigate("/super-admin/login");
      return;
    }

    if (id) {
      loadData();
    }
  }, [token, navigate, id, loadFromStorage]);

  const loadData = async () => {
    if (!id) return;
    try {
      setFeaturesLoading(true);
      const [orgData, usersData, featuresData] = await Promise.all([
        superAdminApi.getOrganizationById(id),
        superAdminApi.getOrganizationUsers(id),
        superAdminApi.getOrganizationFeatures(id).catch(() => []),
      ]);
      setOrganization(orgData);
      setUsers(usersData);
      setFeatures(featuresData || []);
    } catch (error) {
      console.error("Failed to load organization data:", error);
    } finally {
      setLoading(false);
      setFeaturesLoading(false);
    }
  };

  const handleToggleFeature = async (featureKey: string, isEnabled: boolean) => {
    if (!id) return;
    setFeaturesLoading(true);
    try {
      const updated = await superAdminApi.toggleOrganizationFeature(id, featureKey, isEnabled);
      setFeatures((prev) => {
        const exists = prev.find((f) => f.featureKey === featureKey);
        if (exists) {
          return prev.map((f) => (f.featureKey === featureKey ? updated : f));
        }
        return [...prev, updated];
      });
      toast.success(`Feature ${isEnabled ? "enabled" : "disabled"} successfully`);
    } catch (error: any) {
      console.error("Failed to toggle feature:", error);
      toast.error(error?.response?.data?.message || "Failed to toggle feature");
    } finally {
      setFeaturesLoading(false);
    }
  };

  const featureLabels: Record<string, { en: string; ar: string }> = {
    accounting_system: { en: "Accounting System", ar: "النظام المحاسبي" },
    advanced_reports: { en: "Advanced Reports", ar: "التقارير المتقدمة" },
    employee_management: { en: "Employee Management", ar: "إدارة الموظفين" },
    customer_management: { en: "Customer Management", ar: "إدارة العملاء" },
    inventory_management: { en: "Inventory Management", ar: "إدارة المخزون" },
    multi_branch: { en: "Multi-Branch", ar: "متعدد الفروع" },
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-black" />
      </div>
    );
  }

  if (!organization) {
    return <div className="text-black">Organization not found</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          onClick={() => navigate("/super-admin/organizations")}
          className="text-black hover:bg-gray-100"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-black mb-2">{organization.name}</h1>
          <p className="text-gray-600">Organization details and statistics</p>
        </div>
      </div>

      {/* Organization Info */}
      <Card className="bg-white border-2 border-black">
        <CardHeader>
          <CardTitle className="text-black">Organization Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">Name</p>
              <p className="font-medium text-black">{organization.name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Code</p>
              <p className="font-medium text-black">{organization.code}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Email</p>
              <p className="font-medium text-black">{organization.email || "N/A"}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Phone</p>
              <p className="font-medium text-black">{organization.phone || "N/A"}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Country</p>
              <p className="font-medium text-black">{organization.country || "N/A"}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Status</p>
              <Badge
                variant={organization.isActive ? "default" : "destructive"}
                className={organization.isActive ? "bg-green-600" : "bg-red-600"}
              >
                {organization.isActive ? "Active" : "Suspended"}
              </Badge>
            </div>
            <div>
              <p className="text-sm text-gray-600">Subscription</p>
              <p className="font-medium text-black">
                {organization.subscription?.name || "No subscription"}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Subscription Expires</p>
              <p className="font-medium text-black">
                {organization.subscriptionExpiresAt
                  ? new Date(organization.subscriptionExpiresAt).toLocaleDateString()
                  : "N/A"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Statistics */}
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <Card className="bg-white border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-black">Users</CardTitle>
            <Users className="h-4 w-4 text-black" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-black">{organization.stats.usersCount}</div>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-black">Work Orders</CardTitle>
            <ClipboardList className="h-4 w-4 text-black" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-black">{organization.stats.workOrdersCount}</div>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-black">Invoices</CardTitle>
            <FileText className="h-4 w-4 text-black" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-black">{organization.stats.invoicesCount}</div>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-black">Payments</CardTitle>
            <CreditCard className="h-4 w-4 text-black" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-black">{organization.stats.paymentsCount}</div>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-black">Loyalty Cards</CardTitle>
            <Gift className="h-4 w-4 text-black" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-black">{organization.stats.loyaltyCardsCount}</div>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-black">Services</CardTitle>
            <Wrench className="h-4 w-4 text-black" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-black">{organization.stats.servicesCount}</div>
          </CardContent>
        </Card>
      </div>

      {/* Users and Features Tabs */}
      <Tabs defaultValue="users" className="w-full">
        <TabsList className="bg-white border-2 border-black">
          <TabsTrigger value="users" className="text-black data-[state=active]:bg-black data-[state=active]:text-white">
            <Users className="h-4 w-4 mr-2" />
            Users
          </TabsTrigger>
          <TabsTrigger value="features" className="text-black data-[state=active]:bg-black data-[state=active]:text-white">
            <Settings className="h-4 w-4 mr-2" />
            Features
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-4">
          <Card className="bg-white border-2 border-black">
            <CardHeader>
              <CardTitle className="text-black">Organization Users</CardTitle>
            </CardHeader>
            <CardContent>
              {users.length === 0 ? (
                <p className="text-gray-600">No users found</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-black">
                      <TableHead className="text-black">Name</TableHead>
                      <TableHead className="text-black">Email</TableHead>
                      <TableHead className="text-black">Role</TableHead>
                      <TableHead className="text-black">Status</TableHead>
                      <TableHead className="text-black">Created At</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id} className="border-gray-300">
                        <TableCell className="font-medium text-black">{user.fullName}</TableCell>
                        <TableCell className="text-gray-600">{user.email}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="border-black text-black">
                            {user.roleEnum || "N/A"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={user.isActive ? "default" : "destructive"}
                            className={user.isActive ? "bg-green-600" : "bg-red-600"}
                          >
                            {user.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-gray-600">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="features" className="mt-4">
          <Card className="bg-white border-2 border-black">
            <CardHeader>
              <CardTitle className="text-black">Organization Features</CardTitle>
            </CardHeader>
            <CardContent>
              {featuresLoading && features.length === 0 ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-black" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-black">
                      <TableHead className="text-black">Feature</TableHead>
                      <TableHead className="text-black">Key</TableHead>
                      <TableHead className="text-black">Status</TableHead>
                      <TableHead className="text-black">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Object.keys(featureLabels).map((featureKey) => {
                      const label = featureLabels[featureKey] || { en: featureKey, ar: featureKey };
                      const featureState = features.find((f) => f.featureKey === featureKey);
                      const isEnabled = featureState ? featureState.isEnabled : true; // default enabled during development

                      return (
                        <TableRow key={featureKey} className="border-gray-300">
                          <TableCell className="font-medium text-black">{label.en}</TableCell>
                          <TableCell className="text-gray-600">{featureKey}</TableCell>
                          <TableCell>
                            <Badge
                              variant={isEnabled ? "default" : "destructive"}
                              className={isEnabled ? "bg-green-600" : "bg-red-600"}
                            >
                              {isEnabled ? "Enabled" : "Disabled"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Switch
                              checked={isEnabled}
                              onCheckedChange={(checked) => handleToggleFeature(featureKey, checked)}
                              disabled={featuresLoading}
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
