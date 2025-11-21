import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSuperAdminAuthStore } from "@/stores/useSuperAdminAuthStore";
import { superAdminApi, Subscription } from "@/api/superAdminApi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Plus, Edit, Trash2 } from "lucide-react";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function SuperAdminSubscriptions() {
  const { token, loadFromStorage } = useSuperAdminAuthStore();
  const navigate = useNavigate();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState<Subscription | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    workOrderLimit: "",
    usersLimit: "",
    status: "active" as "active" | "paused" | "expired",
  });

  useEffect(() => {
    loadFromStorage();
    if (!token) {
      navigate("/super-admin/login");
      return;
    }

    loadSubscriptions();
  }, [token, navigate, loadFromStorage]);

  const loadSubscriptions = async () => {
    try {
      const data = await superAdminApi.getSubscriptions();
      setSubscriptions(data);
    } catch (error) {
      console.error("Failed to load subscriptions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      await superAdminApi.createSubscription({
        name: formData.name,
        description: formData.description || undefined,
        price: parseFloat(formData.price),
        workOrderLimit: formData.workOrderLimit ? parseInt(formData.workOrderLimit) : undefined,
        usersLimit: formData.usersLimit ? parseInt(formData.usersLimit) : undefined,
        status: formData.status,
      });
      setIsCreateDialogOpen(false);
      setFormData({
        name: "",
        description: "",
        price: "",
        workOrderLimit: "",
        usersLimit: "",
        status: "active",
      });
      await loadSubscriptions();
    } catch (error) {
      console.error("Failed to create subscription:", error);
    }
  };

  const handleEdit = async () => {
    if (!selectedSubscription) return;
    try {
      await superAdminApi.updateSubscription(selectedSubscription.id, {
        name: formData.name,
        description: formData.description || undefined,
        price: parseFloat(formData.price),
        workOrderLimit: formData.workOrderLimit ? parseInt(formData.workOrderLimit) : undefined,
        usersLimit: formData.usersLimit ? parseInt(formData.usersLimit) : undefined,
        status: formData.status,
      });
      setIsEditDialogOpen(false);
      setSelectedSubscription(null);
      await loadSubscriptions();
    } catch (error) {
      console.error("Failed to update subscription:", error);
    }
  };

  const handleDelete = async () => {
    if (!selectedSubscription) return;
    try {
      await superAdminApi.deleteSubscription(selectedSubscription.id);
      setDeleteDialogOpen(false);
      setSelectedSubscription(null);
      await loadSubscriptions();
    } catch (error) {
      console.error("Failed to delete subscription:", error);
    }
  };

  const openEditDialog = (subscription: Subscription) => {
    setSelectedSubscription(subscription);
    setFormData({
      name: subscription.name,
      description: subscription.description || "",
      price: subscription.price.toString(),
      workOrderLimit: subscription.workOrderLimit?.toString() || "",
      usersLimit: subscription.usersLimit?.toString() || "",
      status: subscription.status,
    });
    setIsEditDialogOpen(true);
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
          <h1 className="text-3xl font-bold text-black mb-2">Subscriptions</h1>
          <p className="text-gray-600">Manage subscription plans</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-black text-white hover:bg-gray-800">
              <Plus className="h-4 w-4 mr-2" />
              Create Subscription
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-white border-2 border-black">
            <DialogHeader>
              <DialogTitle className="text-black">Create Subscription Plan</DialogTitle>
              <DialogDescription className="text-gray-600">
                Create a new subscription plan for organizations
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name" className="text-black">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="bg-white border-black text-black"
                />
              </div>
              <div>
                <Label htmlFor="description" className="text-black">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="bg-white border-black text-black"
                />
              </div>
              <div>
                <Label htmlFor="price" className="text-black">Price</Label>
                <Input
                  id="price"
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="bg-white border-black text-black"
                />
              </div>
              <div>
                <Label htmlFor="workOrderLimit" className="text-black">Work Order Limit</Label>
                <Input
                  id="workOrderLimit"
                  type="number"
                  value={formData.workOrderLimit}
                  onChange={(e) => setFormData({ ...formData, workOrderLimit: e.target.value })}
                  className="bg-white border-black text-black"
                  placeholder="Leave empty for unlimited"
                />
              </div>
              <div>
                <Label htmlFor="usersLimit" className="text-black">Users Limit</Label>
                <Input
                  id="usersLimit"
                  type="number"
                  value={formData.usersLimit}
                  onChange={(e) => setFormData({ ...formData, usersLimit: e.target.value })}
                  className="bg-white border-black text-black"
                  placeholder="Leave empty for unlimited"
                />
              </div>
              <div>
                <Label htmlFor="status" className="text-black">Status</Label>
                <select
                  id="status"
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value as "active" | "paused" | "expired" })
                  }
                  className="w-full p-2 border-2 border-black bg-white text-black rounded"
                >
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="expired">Expired</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="ghost"
                onClick={() => setIsCreateDialogOpen(false)}
                className="text-black border-black"
              >
                Cancel
              </Button>
              <Button onClick={handleCreate} className="bg-black text-white hover:bg-gray-800">
                Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-white border-2 border-black">
        <CardHeader>
          <CardTitle className="text-black">All Subscriptions</CardTitle>
        </CardHeader>
        <CardContent>
          {subscriptions.length === 0 ? (
            <p className="text-gray-600">No subscriptions found</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-black">
                  <TableHead className="text-black">Name</TableHead>
                  <TableHead className="text-black">Price</TableHead>
                  <TableHead className="text-black">Work Order Limit</TableHead>
                  <TableHead className="text-black">Users Limit</TableHead>
                  <TableHead className="text-black">Status</TableHead>
                  <TableHead className="text-black">Created At</TableHead>
                  <TableHead className="text-black">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subscriptions.map((subscription) => (
                  <TableRow key={subscription.id} className="border-gray-300">
                    <TableCell className="font-medium text-black">{subscription.name}</TableCell>
                    <TableCell className="text-gray-600">${subscription.price}</TableCell>
                    <TableCell className="text-gray-600">
                      {subscription.workOrderLimit || "Unlimited"}
                    </TableCell>
                    <TableCell className="text-gray-600">
                      {subscription.usersLimit || "Unlimited"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          subscription.status === "active"
                            ? "default"
                            : subscription.status === "paused"
                            ? "secondary"
                            : "destructive"
                        }
                        className={
                          subscription.status === "active"
                            ? "bg-green-600"
                            : subscription.status === "paused"
                            ? "bg-yellow-600"
                            : "bg-red-600"
                        }
                      >
                        {subscription.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-gray-600">
                      {new Date(subscription.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(subscription)}
                          className="text-black hover:bg-gray-100"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedSubscription(subscription);
                            setDeleteDialogOpen(true);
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

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="bg-white border-2 border-black">
          <DialogHeader>
            <DialogTitle className="text-black">Edit Subscription Plan</DialogTitle>
            <DialogDescription className="text-gray-600">
              Update subscription plan details
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-name" className="text-black">Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="bg-white border-black text-black"
              />
            </div>
            <div>
              <Label htmlFor="edit-description" className="text-black">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="bg-white border-black text-black"
              />
            </div>
            <div>
              <Label htmlFor="edit-price" className="text-black">Price</Label>
              <Input
                id="edit-price"
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="bg-white border-black text-black"
              />
            </div>
            <div>
              <Label htmlFor="edit-workOrderLimit" className="text-black">Work Order Limit</Label>
              <Input
                id="edit-workOrderLimit"
                type="number"
                value={formData.workOrderLimit}
                onChange={(e) => setFormData({ ...formData, workOrderLimit: e.target.value })}
                className="bg-white border-black text-black"
                placeholder="Leave empty for unlimited"
              />
            </div>
            <div>
              <Label htmlFor="edit-usersLimit" className="text-black">Users Limit</Label>
              <Input
                id="edit-usersLimit"
                type="number"
                value={formData.usersLimit}
                onChange={(e) => setFormData({ ...formData, usersLimit: e.target.value })}
                className="bg-white border-black text-black"
                placeholder="Leave empty for unlimited"
              />
            </div>
            <div>
              <Label htmlFor="edit-status" className="text-black">Status</Label>
              <select
                id="edit-status"
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value as "active" | "paused" | "expired" })
                }
                className="w-full p-2 border-2 border-black bg-white text-black rounded"
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="expired">Expired</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setIsEditDialogOpen(false)}
              className="text-black border-black"
            >
              Cancel
            </Button>
            <Button onClick={handleEdit} className="bg-black text-white hover:bg-gray-800">
              Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-white border-2 border-black">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-black">Delete Subscription</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-600">
              Are you sure you want to delete {selectedSubscription?.name}? This action cannot be
              undone and will fail if the subscription is assigned to any organizations.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-black border-black">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-black text-white hover:bg-gray-800"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

