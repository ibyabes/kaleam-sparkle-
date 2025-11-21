import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useTechnicianDetail } from "@/hooks/useTechnicianDetail";
import { Phone, MapPin, Calendar, Package } from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const TechnicianDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { technician, workOrders, monthlyStats, loading } = useTechnicianDetail(id || "");

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      waiting: { label: t("workOrders.status.waiting"), variant: "secondary" as const },
      in_progress: { label: t("workOrders.status.in_progress"), variant: "default" as const },
      completed: { label: t("workOrders.status.completed"), variant: "outline" as const },
      pending: { label: t("workOrders.status.pending"), variant: "outline" as const },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.waiting;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Card className="p-6">
          <Skeleton className="h-24 w-full" />
        </Card>
        <Card className="p-6">
          <Skeleton className="h-64 w-full" />
        </Card>
      </div>
    );
  }

  if (!technician) {
    return (
      <div className="space-y-6">
        <PageHeader title="الفني غير موجود" showBack />
        <Card className="p-6 text-center text-muted-foreground">
          لم يتم العثور على الفني المطلوب
        </Card>
      </div>
    );
  }

  const currentStats = {
    total: workOrders.length,
    completed: workOrders.filter((o) => o.status === "completed").length,
    inProgress: workOrders.filter((o) => o.status === "in_progress").length,
    pending: workOrders.filter((o) => o.status === "pending").length,
    waiting: workOrders.filter((o) => o.status === "waiting").length,
  };

  return (
    <div className="space-y-6">
      <PageHeader title="تفاصيل الفني" showBack />

      {/* Technician Info Card */}
      <Card className="p-6">
        <div className="flex items-start gap-6">
          <Avatar className="h-24 w-24">
            <AvatarImage src={technician.avatar_url || undefined} />
            <AvatarFallback className="text-2xl">
              {technician.name.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 space-y-4">
            <div>
              <h2 className="text-2xl font-bold mb-2">{technician.name}</h2>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                {technician.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    <span dir="ltr">{technician.phone}</span>
                  </div>
                )}
                {technician.address && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    <span>{technician.address}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center p-3 rounded-lg bg-primary/5">
                <div className="text-2xl font-bold text-primary">{currentStats.total}</div>
                <div className="text-xs text-muted-foreground">إجمالي الأوامر</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-green-500/5">
                <div className="text-2xl font-bold text-green-600">{currentStats.completed}</div>
                <div className="text-xs text-muted-foreground">مكتملة</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-blue-500/5">
                <div className="text-2xl font-bold text-blue-600">{currentStats.inProgress}</div>
                <div className="text-xs text-muted-foreground">قيد التنفيذ</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-yellow-500/5">
                <div className="text-2xl font-bold text-yellow-600">{currentStats.pending}</div>
                <div className="text-xs text-muted-foreground">معلقة</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-orange-500/5">
                <div className="text-2xl font-bold text-orange-600">{currentStats.waiting}</div>
                <div className="text-xs text-muted-foreground">في الانتظار</div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Monthly Performance */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          الأداء الشهري (آخر 6 أشهر)
        </h3>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>الشهر</TableHead>
                <TableHead className="text-center">إجمالي</TableHead>
                <TableHead className="text-center">مكتملة</TableHead>
                <TableHead className="text-center">قيد التنفيذ</TableHead>
                <TableHead className="text-center">معلقة</TableHead>
                <TableHead className="text-center">في الانتظار</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {monthlyStats.map((stat) => (
                <TableRow key={stat.month}>
                  <TableCell className="font-medium">{stat.month}</TableCell>
                  <TableCell className="text-center font-semibold">{stat.total}</TableCell>
                  <TableCell className="text-center text-green-600">{stat.completed}</TableCell>
                  <TableCell className="text-center text-blue-600">{stat.inProgress}</TableCell>
                  <TableCell className="text-center text-yellow-600">{stat.pending}</TableCell>
                  <TableCell className="text-center text-orange-600">{stat.waiting}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Work Orders List */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Package className="h-5 w-5" />
          أوامر العمل ({workOrders.length})
        </h3>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>رقم الأمر</TableHead>
                <TableHead>العميل</TableHead>
                <TableHead>المركبة</TableHead>
                <TableHead>الخدمة</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead>التاريخ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {workOrders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    لا توجد أوامر عمل
                  </TableCell>
                </TableRow>
              ) : (
                workOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.work_order_number}</TableCell>
                    <TableCell>{order.customer_name}</TableCell>
                    <TableCell>{order.vehicle_plate}</TableCell>
                    <TableCell>{order.service_name}</TableCell>
                    <TableCell>{getStatusBadge(order.status)}</TableCell>
                    <TableCell>
                      {format(new Date(order.created_at), "dd MMM yyyy", {
                        locale: i18n.language === "ar" ? ar : undefined,
                      })}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
};

export default TechnicianDetail;
