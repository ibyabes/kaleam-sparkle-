import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUsers, useDeleteUser } from "@/hooks/useUsers";
import { authApi } from "@/api/authApi";
import { storageApi, StorageBucket } from "@/api/storageApi";
import { User, UserRole } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Plus, Pencil, Trash2, Loader2, User as UserIcon, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";

// Using User type from types/index.ts

const EmployeeManagement = () => {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const { user, organizationId } = useAuthStore();
  const { data: employees = [], isLoading: employeesLoading, refetch: refetchEmployees } = useUsers(organizationId || undefined);
  const deleteUserMutation = useDeleteUser();

  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<User | null>(null);
  const [uploading, setUploading] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [role, setRole] = useState("technician");
  const [salaryType, setSalaryType] = useState<"monthly" | "daily" | "hourly">("monthly");
  const [salaryValue, setSalaryValue] = useState("");
  const [commissionEnabled, setCommissionEnabled] = useState(false);
  const [commissionPercentage, setCommissionPercentage] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const roles = [
    { value: UserRole.ADMIN, labelEn: "Admin", labelAr: "مدير" },
    { value: UserRole.MANAGER, labelEn: "Manager", labelAr: "مدير عام" },
    { value: UserRole.CASHIER, labelEn: "Cashier", labelAr: "محاسب" },
    { value: UserRole.TECHNICIAN, labelEn: "Technician", labelAr: "فني" },
  ];

  const salaryTypes = [
    { value: "monthly", labelEn: "Monthly", labelAr: "شهري" },
    { value: "daily", labelEn: "Daily", labelAr: "يومي" },
    { value: "hourly", labelEn: "Hourly", labelAr: "بالساعة" },
  ];

  // Employees are loaded via useUsers hook
  // No need for separate loadEmployees function

  const resetForm = () => {
    setFullName("");
    setEmail("");
    setPassword("");
    setPhone("");
    setAddress("");
    setRole("technician");
    setSalaryType("monthly");
    setSalaryValue("");
    setCommissionEnabled(false);
    setCommissionPercentage("");
    setAvatarFile(null);
    setAvatarPreview(null);
    setEditingEmployee(null);
  };

  const handleEdit = (employee: User) => {
    setEditingEmployee(employee);
    setFullName(employee.fullName || "");
    setPhone(""); // Phone not in User type - would need to extend if needed
    setAddress(""); // Address not in User type - would need to extend if needed
    setRole(employee.role || UserRole.TECHNICIAN);
    setSalaryType("monthly"); // Salary fields not in User type - would need to extend if needed
    setSalaryValue("");
    setCommissionEnabled(false);
    setCommissionPercentage("");
    setAvatarPreview(null); // Avatar not in User type - would need to extend if needed
    setDialogOpen(true);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!fullName.trim()) {
      toast({
        variant: "destructive",
        title: t("common.error"),
        description: t("settings.employees.form.nameRequired"),
      });
      return;
    }

    // Validate organizationId - critical for employee creation
    if (!organizationId) {
      console.error("OrganizationId is missing:", { user, organizationId });
      toast({
        variant: "destructive",
        title: t("common.error"),
        description: "Organization not found. Please log out and log in again, or contact support.",
      });
      return;
    }

    console.log("Creating employee with:", { 
      fullName: fullName.trim(), 
      email: email.trim(), 
      role, 
      organizationId 
    });

    setLoading(true);
    setUploading(true);

    try {
      let avatarUrl: string | null = null;

      // Upload avatar if provided
      if (avatarFile) {
        try {
          const uploadResult = await storageApi.uploadFile(
            StorageBucket.COMPANY_LOGOS,
            avatarFile,
            `employees/${Date.now()}-${avatarFile.name}`
          );
          avatarUrl = uploadResult.url;
        } catch (uploadError: any) {
          console.error("Avatar upload error:", uploadError);
          // Continue without avatar if upload fails
        }
      }

      if (editingEmployee) {
        // Update existing employee
        const { usersApi } = await import("@/api/usersApi");
        await usersApi.update(editingEmployee.id, {
          fullName: fullName.trim(),
          role: role as UserRole,
        });

        toast({
          title: t("common.success"),
          description: t("settings.employees.employeeUpdated"),
        });
      } else {
        // Create new employee
        if (!email || !password) {
          toast({
            variant: "destructive",
            title: t("common.error"),
            description: t("settings.employees.form.emailPasswordRequired"),
          });
          setLoading(false);
          setUploading(false);
          return;
        }

        // Validate organizationId before creating employee
        if (!organizationId) {
          toast({
            variant: "destructive",
            title: t("common.error"),
            description: "Organization not found. Please ensure you are logged in and have an organization.",
          });
          setLoading(false);
          setUploading(false);
          return;
        }

        // Use register endpoint to create employee
        try {
          const registerResponse = await authApi.register({
            fullName: fullName.trim(),
            email: email.trim(),
            password: password,
            role: role as UserRole,
            organizationId: organizationId,
          });

          console.log("Employee created successfully:", registerResponse);

          toast({
            title: t("common.success"),
            description: t("settings.employees.employeeCreated"),
          });
        } catch (registerError: any) {
          console.error("Error creating employee:", registerError);
          // Re-throw to be caught by outer catch
          throw registerError;
        }
      }

      await refetchEmployees();
      setDialogOpen(false);
      resetForm();
    } catch (error: any) {
      console.error("Error in handleSubmit:", error);
      console.error("Error details:", {
        message: error?.message,
        response: error?.response?.data,
        status: error?.response?.status,
        organizationId,
        user,
      });

      // Check if error is from Supabase (PGRST116)
      if (error?.response?.data?.code === "PGRST116" || error?.message?.includes("PGRST116")) {
        toast({
          variant: "destructive",
          title: t("common.error"),
          description: "Database error. Please ensure you are using the NestJS API and not Supabase. Check console for details.",
        });
      } else {
        toast({
          variant: "destructive",
          title: t("common.error"),
          description: error?.response?.data?.message || error?.message || "An error occurred while creating the employee",
        });
      }
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  const handleDelete = async (employeeId: string) => {
    if (!confirm(t("settings.employees.confirmDelete"))) return;

    setLoading(true);
    try {
      await deleteUserMutation.mutateAsync(employeeId);

      toast({
        title: t("common.success"),
        description: t("settings.employees.employeeDeleted"),
      });

      await refetchEmployees();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: t("common.error"),
        description: error?.response?.data?.message || error?.message || "Failed to delete employee",
      });
    } finally {
      setLoading(false);
    }
  };

  const getRoleLabel = (roleValue: UserRole) => {
    const roleObj = roles.find((r) => r.value === roleValue);
    return i18n.language === "ar" ? roleObj?.labelAr : roleObj?.labelEn;
  };

  const getRoleBadgeColor = (roleValue: UserRole) => {
    switch (roleValue) {
      case UserRole.ADMIN: return "bg-primary text-primary-foreground";
      case UserRole.MANAGER: return "bg-secondary text-secondary-foreground";
      case UserRole.TECHNICIAN: return "bg-green-500 text-white";
      case UserRole.CASHIER: return "bg-yellow-500 text-white";
      default: return "bg-muted text-muted-foreground";
    }
  };

  if (employeesLoading && employees.length === 0) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold">{t("settings.employees.title")}</h3>
          <p className="text-sm text-muted-foreground">
            {t("settings.employees.subtitle")}
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              {t("settings.employees.addEmployee")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingEmployee
                  ? t("settings.employees.editEmployee")
                  : t("settings.employees.addEmployee")}
              </DialogTitle>
              <DialogDescription>
                {t("settings.employees.subtitle")}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Avatar Upload */}
              <div className="flex flex-col items-center gap-4">
                <Avatar className="h-24 w-24">
                  {avatarPreview ? (
                    <AvatarImage src={avatarPreview} />
                  ) : (
                    <AvatarFallback className="bg-primary/10">
                      <UserIcon className="h-12 w-12 text-primary" />
                    </AvatarFallback>
                  )}
                </Avatar>
                <div>
                  <input
                    type="file"
                    id="avatar-upload"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarChange}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById("avatar-upload")?.click()}
                    disabled={uploading}
                  >
                    {uploading ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Upload className="h-4 w-4 mr-2" />
                    )}
                    {t("settings.employees.form.uploadAvatar")}
                  </Button>
                </div>
              </div>

              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t("settings.employees.form.fullName")} *</Label>
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t("settings.employees.form.fullNamePlaceholder")}
                  />
                </div>

                <div className="space-y-2">
                  <Label>{t("settings.employees.form.phone")}</Label>
                  <Input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="05xxxxxxxx"
                  />
                </div>
              </div>

              {/* Email & Password (only for new employees) */}
              {!editingEmployee && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t("settings.employees.form.email")} *</Label>
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t("settings.employees.form.emailPlaceholder")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>{t("settings.employees.form.password")} *</Label>
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t("settings.employees.form.passwordPlaceholder")}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label>{t("settings.employees.form.address")}</Label>
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t("settings.employees.form.addressPlaceholder")}
                />
              </div>

              {/* Role */}
              <div className="space-y-2">
                <Label>{t("settings.employees.form.role")} *</Label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {i18n.language === "ar" ? r.labelAr : r.labelEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Salary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t("settings.employees.form.salaryType")}</Label>
                  <Select value={salaryType} onValueChange={(v: any) => setSalaryType(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {salaryTypes.map((st) => (
                        <SelectItem key={st.value} value={st.value}>
                          {i18n.language === "ar" ? st.labelAr : st.labelEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t("settings.employees.form.salaryValue")}</Label>
                  <Input
                    type="number"
                    value={salaryValue}
                    onChange={(e) => setSalaryValue(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Commission */}
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <Label>{t("settings.employees.form.commissionEnabled")}</Label>
                <Switch
                  checked={commissionEnabled}
                  onCheckedChange={setCommissionEnabled}
                />
              </div>

              {commissionEnabled && (
                <div className="space-y-2">
                  <Label>{t("settings.employees.form.commissionPercentage")}</Label>
                  <Input
                    type="number"
                    value={commissionPercentage}
                    onChange={(e) => setCommissionPercentage(e.target.value)}
                    placeholder="0"
                    min="0"
                    max="100"
                  />
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                  className="flex-1"
                >
                  {t("common.cancel")}
                </Button>
                <Button type="submit" disabled={loading} className="flex-1">
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingEmployee ? t("common.edit") : t("common.create")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {employees.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">{t("settings.employees.noEmployees")}</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {employees.map((employee) => (
            <Card key={employee.id} className="p-4">
              <div className="flex items-start gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarFallback>
                    <UserIcon className="h-6 w-6" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold truncate">
                    {employee.fullName || t("settings.employees.noName")}
                  </h4>
                  <p className="text-sm text-muted-foreground">{employee.email}</p>
                  <Badge className={`mt-2 ${getRoleBadgeColor(employee.role)}`}>
                    {getRoleLabel(employee.role)}
                  </Badge>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleEdit(employee)}
                >
                  <Pencil className="h-4 w-4 mr-1" />
                  {t("common.edit")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(employee.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default EmployeeManagement;
