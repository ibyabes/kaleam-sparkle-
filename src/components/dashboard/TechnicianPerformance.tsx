import { motion } from "framer-motion";
import { Trophy, Award, Medal } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

interface Technician {
  id: string;
  name: string;
  avatar_url: string | null;
  completedOrders: number;
  inProgressOrders: number;
  pendingOrders: number;
  waitingOrders: number;
  totalOrders: number;
}

interface TechnicianPerformanceProps {
  technicians: Technician[];
  loading: boolean;
}

export const TechnicianPerformance = ({ technicians, loading }: TechnicianPerformanceProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const getMedalIcon = (index: number) => {
    switch (index) {
      case 0:
        return <Trophy className="h-5 w-5 text-yellow-500" />;
      case 1:
        return <Award className="h-5 w-5 text-gray-400" />;
      case 2:
        return <Medal className="h-5 w-5 text-orange-600" />;
      default:
        return null;
    }
  };

  const maxOrders = technicians[0]?.totalOrders || 1;

  if (loading) {
    return (
      <Card className="p-6 bg-card/50 backdrop-blur-sm border-border/50">
        <Skeleton className="h-6 w-48 mb-4" />
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </Card>
    );
  }

  if (technicians.length === 0) {
    return (
      <Card className="p-6 bg-card/50 backdrop-blur-sm border-border/50">
        <h3 className="text-lg font-semibold mb-4">{t("dashboard.technicians.title")}</h3>
        <div className="text-center py-8 text-muted-foreground">
          <p>{t("dashboard.technicians.empty")}</p>
        </div>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
    >
      <Card className="p-6 bg-card/50 backdrop-blur-sm border-border/50">
        <div className="flex items-center gap-2 mb-6">
          <Trophy className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">{t("dashboard.technicians.title")}</h3>
        </div>

        <div className="space-y-4">
          {technicians.map((technician, index) => (
            <motion.div
              key={technician.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 + index * 0.1 }}
              onClick={() => navigate(`/technicians/${technician.id}`)}
              className={cn(
                "flex items-center gap-4 p-4 rounded-lg transition-all cursor-pointer hover:scale-[1.02]",
                index < 3
                  ? "bg-gradient-to-r from-primary/5 to-primary/10 hover:from-primary/10 hover:to-primary/15"
                  : "bg-card/30 hover:bg-card/50"
              )}
            >
              <div className="flex items-center gap-3 flex-1">
                <div className="relative">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={technician.avatar_url || undefined} />
                    <AvatarFallback>
                      {technician.name.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {index < 3 && (
                    <div className="absolute -top-1 -right-1 bg-card rounded-full p-1">
                      {getMedalIcon(index)}
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium truncate">{technician.name}</p>
                    <span className="text-sm font-semibold text-primary">
                      {technician.totalOrders} أمر
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-xs mb-2">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">🟢 مكتمل:</span>
                      <span className="font-medium">{technician.completedOrders}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">🟡 قيد العمل:</span>
                      <span className="font-medium">{technician.inProgressOrders}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">🔴 معلق:</span>
                      <span className="font-medium">{technician.pendingOrders}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">⚪ منتظر:</span>
                      <span className="font-medium">{technician.waitingOrders}</span>
                    </div>
                  </div>
                  
                  <Progress 
                    value={(technician.totalOrders / maxOrders) * 100} 
                    className="h-2"
                  />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </Card>
    </motion.div>
  );
};
