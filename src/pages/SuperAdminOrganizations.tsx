import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSuperAdminAuthStore } from "@/stores/useSuperAdminAuthStore";
import { superAdminApi, Organization } from "@/api/superAdminApi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Eye, Ban, CheckCircle, Trash2, Edit } from "lucide-react";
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

export default function SuperAdminOrganizations() {
  const { token, loadFromStorage } = useSuperAdminAuthStore();
  const navigate = useNavigate();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);
  const [actionType, setActionType] = useState<"suspend" | "activate" | "delete" | null>(null);

  useEffect(() => {
    loadFromStorage();
    if (!token) {
      navigate("/super-admin/login");
      return;
    }

    loadOrganizations();
  }, [token, navigate, loadFromStorage]);

  const loadOrganizations = async () => {
    try {
      const data = await superAdminApi.getOrganizations();
      setOrganizations(data);
    } catch (error) {
      console.error("Failed to load organizations:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSuspend = async (org: Organization) => {
    try {
      await superAdminApi.updateOrganizationStatus(org.id, false);
      await loadOrganizations();
      setActionType(null);
      setSelectedOrg(null);
    } catch (error) {
      console.error("Failed to suspend organization:", error);
    }
  };

  const handleActivate = async (org: Organization) => {
    try {
      await superAdminApi.updateOrganizationStatus(org.id, true);
      await loadOrganizations();
      setActionType(null);
      setSelectedOrg(null);
    } catch (error) {
      console.error("Failed to activate organization:", error);
    }
  };

  const handleDelete = async (org: Organization) => {
    try {
      await superAdminApi.deleteOrganization(org.id);
      await loadOrganizations();
      setActionType(null);
      setSelectedOrg(null);
    } catch (error) {
      console.error("Failed to delete organization:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-black" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-black mb-2">Organizations</h1>
          <p className="text-gray-600">Manage all organizations in the system</p>
        </div>
      </div>

      <Card className="bg-white border-2 border-black">
        <CardHeader>
          <CardTitle className="text-black">All Organizations</CardTitle>
        </CardHeader>
        <CardContent>
          {organizations.length === 0 ? (
            <p className="text-gray-600">No organizations found</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-black">
                  <TableHead className="text-black">Name</TableHead>
                  <TableHead className="text-black">Country</TableHead>
                  <TableHead className="text-black">Subscription</TableHead>
                  <TableHead className="text-black">Status</TableHead>
                  <TableHead className="text-black">Expires At</TableHead>
                  <TableHead className="text-black">Created At</TableHead>
                  <TableHead className="text-black">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {organizations.map((org) => (
                  <TableRow key={org.id} className="border-gray-300">
                    <TableCell className="font-medium text-black">{org.name}</TableCell>
                    <TableCell className="text-gray-600">{org.country || "N/A"}</TableCell>
                    <TableCell className="text-gray-600">
                      {org.subscription?.name || "No subscription"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={org.isActive ? "default" : "destructive"}
                        className={org.isActive ? "bg-green-600" : "bg-red-600"}
                      >
                        {org.isActive ? "Active" : "Suspended"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-gray-600">
                      {org.subscriptionExpiresAt
                        ? new Date(org.subscriptionExpiresAt).toLocaleDateString()
                        : "N/A"}
                    </TableCell>
                    <TableCell className="text-gray-600">
                      {new Date(org.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/super-admin/organizations/${org.id}`)}
                          className="text-black hover:bg-gray-100"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {org.isActive ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedOrg(org);
                              setActionType("suspend");
                            }}
                            className="text-black hover:bg-gray-100"
                          >
                            <Ban className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedOrg(org);
                              setActionType("activate");
                            }}
                            className="text-black hover:bg-gray-100"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedOrg(org);
                            setActionType("delete");
                          }}
                          className="text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Action Dialogs */}
      <AlertDialog open={actionType !== null} onOpenChange={() => setActionType(null)}>
        <AlertDialogContent className="bg-white border-2 border-black">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-black">
              {actionType === "suspend" && "Suspend Organization"}
              {actionType === "activate" && "Activate Organization"}
              {actionType === "delete" && "Delete Organization"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-600">
              {actionType === "suspend" &&
                `Are you sure you want to suspend ${selectedOrg?.name}?`}
              {actionType === "activate" &&
                `Are you sure you want to activate ${selectedOrg?.name}?`}
              {actionType === "delete" &&
                `Are you sure you want to delete ${selectedOrg?.name}? This action cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-black border-black">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!selectedOrg) return;
                if (actionType === "suspend") handleSuspend(selectedOrg);
                if (actionType === "activate") handleActivate(selectedOrg);
                if (actionType === "delete") handleDelete(selectedOrg);
              }}
              className="bg-black text-white hover:bg-gray-800"
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

