import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSuperAdminAuthStore } from "@/stores/useSuperAdminAuthStore";
import { superAdminApi, DashboardStats } from "@/api/superAdminApi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, Users, CreditCard, TrendingUp, AlertCircle, CheckCircle } from "lucide-react";
import { Loader2 } from "lucide-react";

export default function SuperAdminDashboard() {
  const { token, loadFromStorage } = useSuperAdminAuthStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFromStorage();
    if (!token) {
      navigate("/super-admin/login");
      return;
    }

    loadStats();
  }, [token, navigate, loadFromStorage]);

  const loadStats = async () => {
    try {
      const data = await superAdminApi.getDashboardStats();
      setStats(data);
    } catch (error) {
      console.error("Failed to load dashboard stats:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-black" />
      </div>
    );
  }

  if (!stats) {
    return <div className="text-black">Failed to load dashboard stats</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-black mb-2">Dashboard</h1>
        <p className="text-gray-600">System-wide statistics and overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-white border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-black">Total Organizations</CardTitle>
            <Building2 className="h-4 w-4 text-black" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-black">{stats.totalOrganizations}</div>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-black">Active Organizations</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-black">{stats.activeOrganizations}</div>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-black">Suspended Organizations</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-black">{stats.suspendedOrganizations}</div>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-black">Total Users</CardTitle>
            <Users className="h-4 w-4 text-black" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-black">{stats.totalUsers}</div>
          </CardContent>
        </Card>
      </div>

      {/* Subscriptions Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-white border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-black">Total Subscriptions</CardTitle>
            <CreditCard className="h-4 w-4 text-black" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-black">{stats.totalSubscriptions}</div>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-black">Active Subscriptions</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-black">{stats.activeSubscriptions}</div>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-black">Expired Subscriptions</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-black">{stats.expiredSubscriptions}</div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Signups */}
      <Card className="bg-white border-2 border-black">
        <CardHeader>
          <CardTitle className="text-black">Recent Signups (Last 30 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          {stats.recentSignups.length === 0 ? (
            <p className="text-gray-600">No recent signups</p>
          ) : (
            <div className="space-y-2">
              {stats.recentSignups.map((signup) => (
                <div
                  key={signup.id}
                  className="flex items-center justify-between p-3 border border-gray-300 rounded"
                >
                  <div>
                    <p className="font-medium text-black">{signup.name}</p>
                    <p className="text-sm text-gray-600">{signup.country || "No country"}</p>
                  </div>
                  <p className="text-sm text-gray-600">
                    {new Date(signup.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

