import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import { AuthProvider } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/DashboardLayout";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Settings from "./pages/Settings";
import WorkOrderCreate from "./pages/WorkOrderCreate";
import WorkOrderList from "./pages/WorkOrderList";
import WorkOrderDetail from "./pages/WorkOrderDetail";
import InvoiceList from "./pages/InvoiceList";
import InvoiceDetail from "./pages/InvoiceDetail";
import Customers from "./pages/Customers";
import Accounts from "./pages/Accounts";
import AccountLedger from "./pages/AccountLedger";
import Transactions from "./pages/Transactions";
import Expenses from "./pages/Expenses";
import TechnicianDetail from "./pages/TechnicianDetail";
import CustomerLoyaltyCards from "./pages/CustomerLoyaltyCards";
import WarehousesList from "./pages/inventory/WarehousesList";
import WarehouseDetails from "./pages/inventory/WarehouseDetails";
import InventoryItems from "./pages/inventory/InventoryItems";
import InventoryItemDetails from "./pages/inventory/InventoryItemDetails";
import InventoryCategories from "./pages/inventory/InventoryCategories";
import StockMovements from "./pages/inventory/StockMovements";
import StockCount from "./pages/inventory/StockCount";
import NotFound from "./pages/NotFound";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { SuperAdminProtectedRoute } from "@/components/SuperAdminProtectedRoute";
import { SuperAdminLayout } from "@/components/SuperAdminLayout";
import SuperAdminLogin from "./pages/SuperAdminLogin";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import SuperAdminOrganizations from "./pages/SuperAdminOrganizations";
import SuperAdminOrganizationDetail from "./pages/SuperAdminOrganizationDetail";
import SuperAdminSubscriptions from "./pages/SuperAdminSubscriptions";
import { useAuthStore } from "@/stores/useAuthStore";
import { useOrganizationStore } from "@/stores/useOrganizationStore";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true,
      staleTime: 0,
      gcTime: 0, // renamed from cacheTime in v5
      retry: 1,
    },
  },
});

// Component to auto-load organization on login
function AppContent() {
  const { token, organizationId, user } = useAuthStore();
  const { fetchOrganization } = useOrganizationStore();

  useEffect(() => {
    if (token && organizationId && user?.organizationId) {
      // Only fetch if user actually has an organizationId
      fetchOrganization().catch((error) => {
        // Silently handle errors - user might not have organization yet
        console.log('Organization fetch failed (user may not have organization):', error);
      });
    }
  }, [token, organizationId, user?.organizationId, fetchOrganization]);

  return null;
}

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AppContent />
          <BrowserRouter>
            <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Dashboard />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Settings />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <WorkOrderList />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders/create"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <WorkOrderCreate />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders/:id"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <WorkOrderDetail />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/customers"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Customers />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/invoices"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <InvoiceList />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/invoices/:id"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <InvoiceDetail />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/accounts"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Accounts />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/accounts/:accountId/ledger"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <AccountLedger />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/transactions"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Transactions />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/expenses"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Expenses />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/technicians/:id"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <TechnicianDetail />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/loyalty-cards"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <CustomerLoyaltyCards />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            {/* Inventory Routes */}
            <Route
              path="/inventory/warehouses"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <WarehousesList />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/inventory/warehouses/:id"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <WarehouseDetails />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/inventory/items"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <ErrorBoundary>
                      <InventoryItems />
                    </ErrorBoundary>
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/inventory/items/:id"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <InventoryItemDetails />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/inventory/categories"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <InventoryCategories />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/inventory/movements"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <StockMovements />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/inventory/counts"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <StockCount />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            {/* Super Admin Routes */}
            <Route path="/super-admin/login" element={<SuperAdminLogin />} />
            <Route
              path="/super-admin/dashboard"
              element={
                <SuperAdminProtectedRoute>
                  <SuperAdminLayout>
                    <SuperAdminDashboard />
                  </SuperAdminLayout>
                </SuperAdminProtectedRoute>
              }
            />
            <Route
              path="/super-admin/organizations"
              element={
                <SuperAdminProtectedRoute>
                  <SuperAdminLayout>
                    <SuperAdminOrganizations />
                  </SuperAdminLayout>
                </SuperAdminProtectedRoute>
              }
            />
            <Route
              path="/super-admin/organizations/:id"
              element={
                <SuperAdminProtectedRoute>
                  <SuperAdminLayout>
                    <SuperAdminOrganizationDetail />
                  </SuperAdminLayout>
                </SuperAdminProtectedRoute>
              }
            />
            <Route
              path="/super-admin/subscriptions"
              element={
                <SuperAdminProtectedRoute>
                  <SuperAdminLayout>
                    <SuperAdminSubscriptions />
                  </SuperAdminLayout>
                </SuperAdminProtectedRoute>
              }
            />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
