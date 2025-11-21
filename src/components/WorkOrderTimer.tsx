import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Clock, AlertCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { WorkOrderStatus } from "@/types";

interface WorkOrderTimerProps {
  workOrder: {
    status: string;
    createdAt?: string;
    created_at?: string;
    startedAt?: string | null;
    started_at?: string | null;
    services?: {
      estimated_time?: number | null;
      estimatedMinutes?: number | null;
    } | null;
    items?: Array<{
      service?: {
        estimatedMinutes?: number | null;
      } | null;
    }> | null;
  };
  compact?: boolean;
}

export function WorkOrderTimer({ workOrder, compact = false }: WorkOrderTimerProps) {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  
  // Safely get estimated time from various possible locations
  let estimatedMinutes = 0;
  
  // Try to get from items[0].service.estimatedMinutes (most common case)
  if (Array.isArray(workOrder?.items) && workOrder.items.length > 0) {
    // Try first item
    const firstItem = workOrder.items[0];
    if (firstItem?.service?.estimatedMinutes) {
      estimatedMinutes = Number(firstItem.service.estimatedMinutes);
    }
    
    // If not found, try to sum all items' estimated time
    if (estimatedMinutes === 0) {
      const totalEstimated = workOrder.items.reduce((sum, item) => {
        const itemEst = item?.service?.estimatedMinutes ? Number(item.service.estimatedMinutes) : 0;
        return sum + itemEst;
      }, 0);
      if (totalEstimated > 0) {
        estimatedMinutes = totalEstimated;
      }
    }
  }
  
  // Fallback to services object
  if (estimatedMinutes === 0 && workOrder?.services?.estimated_time) {
    estimatedMinutes = Number(workOrder.services.estimated_time);
  } else if (estimatedMinutes === 0 && workOrder?.services?.estimatedMinutes) {
    estimatedMinutes = Number(workOrder.services.estimatedMinutes);
  }

  useEffect(() => {
    const calculateElapsed = () => {
      // Check for both 'in_progress' string and WorkOrderStatus.IN_PROGRESS
      const isInProgress = workOrder?.status === 'in_progress' || workOrder?.status === 'IN_PROGRESS';
      if (!isInProgress) return 0;
      
      // Use startedAt if available, otherwise use createdAt
      const startTime = (workOrder.started_at || workOrder.startedAt)
        ? new Date(workOrder.started_at || workOrder.startedAt!)
        : new Date(workOrder.created_at || workOrder.createdAt || new Date());
      
      const now = new Date();
      const diffMs = now.getTime() - startTime.getTime();
      return Math.floor(diffMs / 60000); // Convert to minutes
    };

    // Initial calculation
    setElapsedMinutes(calculateElapsed());

    // Update every second for real-time display
    const interval = setInterval(() => {
      setElapsedMinutes(calculateElapsed());
    }, 1000);

    return () => clearInterval(interval);
  }, [workOrder?.status, workOrder?.started_at, workOrder?.startedAt, workOrder?.created_at, workOrder?.createdAt]);

  // Check if work order is in progress (support both string and enum)
  const statusStr = String(workOrder?.status || '').toLowerCase();
  const isInProgress = statusStr === 'in_progress';
  
  // Don't show timer if not in progress or invalid workOrder
  if (!workOrder || !isInProgress) {
    return null;
  }

  // Show timer even if no estimated time, but use a default value
  const displayEstimatedMinutes = estimatedMinutes > 0 ? estimatedMinutes : 60; // Default to 60 minutes if not set

  const percentage = (elapsedMinutes / displayEstimatedMinutes) * 100;
  const isOvertime = percentage > 100;
  const isNearDeadline = percentage > 75 && percentage <= 100;
  
  const hours = Math.floor(elapsedMinutes / 60);
  const minutes = elapsedMinutes % 60;
  const estHours = Math.floor(displayEstimatedMinutes / 60);
  const estMinutes = displayEstimatedMinutes % 60;

  // Format time in Arabic style: "31 س 35د" or English: "31h 35m"
  const formatTime = (h: number, m: number) => {
    if (isRTL) {
      if (h > 0) {
        return `${h} ${t("workOrder.timer.hours") || "س"} ${m}${t("workOrder.timer.minutes") || "د"}`;
      }
      return `${m}${t("workOrder.timer.minutes") || "د"}`;
    } else {
      if (h > 0) {
        return `${h}${t("workOrder.timer.hours") || "h"} ${m}${t("workOrder.timer.minutes") || "m"}`;
      }
      return `${m}${t("workOrder.timer.minutes") || "m"}`;
    }
  };

  // Format estimated time (shorter format for "from" display)
  const formatEstimatedTime = (h: number, m: number) => {
    if (isRTL) {
      if (h > 0) {
        return `${h}${t("workOrder.timer.hours") || "س"} ${m}${t("workOrder.timer.minutes") || "د"}`;
      }
      return `${m}${t("workOrder.timer.minutes") || "د"}`;
    } else {
      if (h > 0) {
        return `${h}${t("workOrder.timer.hours") || "h"} ${m}${t("workOrder.timer.minutes") || "m"}`;
      }
      return `${m}${t("workOrder.timer.minutes") || "m"}`;
    }
  };

  const getStatusColor = () => {
    if (isOvertime) return "text-destructive";
    if (isNearDeadline) return "text-yellow-600";
    return "text-green-600";
  };

  const getStatusBadge = () => {
    if (isOvertime) {
      return (
        <Badge variant="destructive" className="animate-pulse">
          <AlertCircle className="h-3 w-3 mr-1" />
          {t("workOrder.overtime") || "Time Exceeded"}
        </Badge>
      );
    }
    if (isNearDeadline) {
      return <Badge variant="outline" className="border-yellow-600 text-yellow-600">{t("workOrder.delayed") || "Delayed"}</Badge>;
    }
    return <Badge variant="outline" className="border-green-600 text-green-600">{t("workOrder.onTime") || "On Time"}</Badge>;
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2 text-sm">
        <Clock className={`h-4 w-4 ${getStatusColor()}`} />
        <span className={getStatusColor()}>
          {formatTime(hours, minutes)} / {formatTime(estHours, estMinutes)}
        </span>
        {getStatusBadge()}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Elapsed Time Section - matches original design exactly */}
      <div className={`flex items-start ${isRTL ? 'justify-end' : 'justify-start'} gap-2`}>
        <Clock className={`h-5 w-5 mt-0.5 ${getStatusColor()}`} />
        <div className={isRTL ? 'text-right' : 'text-left'}>
          <p className={`text-base font-medium ${getStatusColor()}`}>
            {t("workOrder.timeElapsed") || "Time Elapsed"}: {formatTime(hours, minutes)}
          </p>
          <p className="text-sm text-muted-foreground mt-0.5">
            {t("workOrder.timer.of") || "of"} {formatEstimatedTime(estHours, estMinutes)}
          </p>
        </div>
      </div>

      {/* Status Badge - below elapsed time, matches original pink badge */}
      {isOvertime && (
        <div className={isRTL ? 'text-right' : 'text-left'}>
          <Badge variant="destructive" className="bg-pink-100 text-pink-700 border-pink-300 animate-pulse">
            <AlertCircle className="h-3 w-3 mr-1" />
            {t("workOrder.overtime") || "Time Exceeded"}
          </Badge>
        </div>
      )}
      
      {/* Progress Bar - orange when overtime, matches original */}
      <div className="space-y-1">
        <Progress 
          value={Math.min(percentage, 100)} 
          className={`h-2 ${isOvertime ? 'bg-orange-500' : isNearDeadline ? 'bg-yellow-500' : 'bg-green-500'}`}
        />
        <p className={`text-xs text-muted-foreground ${isRTL ? 'text-right' : 'text-left'}`}>
          {percentage.toFixed(0)}%
        </p>
      </div>
    </div>
  );
}
