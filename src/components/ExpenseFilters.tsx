import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, X } from "lucide-react";
import { format } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface ExpenseCategory {
  id: string;
  name: string;
  name_ar: string;
}

export interface ExpenseFiltersType {
  dateFrom?: Date;
  dateTo?: Date;
  categoryId?: string;
  status?: string;
  minAmount?: number;
  maxAmount?: number;
  search?: string;
}

interface ExpenseFiltersProps {
  onFilterChange: (filters: ExpenseFiltersType) => void;
}

export function ExpenseFilters({ onFilterChange }: ExpenseFiltersProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const isRTL = i18n.language === "ar";

  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [filters, setFilters] = useState<ExpenseFiltersType>({});

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user?.id)
        .single();

      if (!profile) return;

      const { data, error } = await supabase
        .from("expense_categories")
        .select("id, name, name_ar")
        .eq("organization_id", profile.organization_id)
        .eq("is_active", true)
        .order("name");

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error("Error loading categories:", error);
    }
  };

  const handleFilterChange = (key: keyof ExpenseFiltersType, value: any) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleClearFilters = () => {
    setFilters({});
    onFilterChange({});
  };

  const hasActiveFilters = Object.keys(filters).some(
    (key) => filters[key as keyof ExpenseFiltersType] !== undefined
  );

  const statuses = ["draft", "pending_approval", "approved", "rejected", "paid"];

  return (
    <div className="space-y-4 p-4 bg-card rounded-lg border">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{t("accounting.expenses.filters.title")}</h3>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={handleClearFilters}>
            <X className="w-4 h-4 mr-2" />
            {t("accounting.expenses.filters.clearFilters")}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Date From */}
        <div className="space-y-2">
          <Label>{t("accounting.expenses.filters.fromDate")}</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !filters.dateFrom && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {filters.dateFrom ? (
                  format(filters.dateFrom, "PPP", { locale: isRTL ? ar : enUS })
                ) : (
                  <span>{t("accounting.expenses.filters.fromDate")}</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={filters.dateFrom}
                onSelect={(date) => handleFilterChange("dateFrom", date)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* Date To */}
        <div className="space-y-2">
          <Label>{t("accounting.expenses.filters.toDate")}</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !filters.dateTo && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {filters.dateTo ? (
                  format(filters.dateTo, "PPP", { locale: isRTL ? ar : enUS })
                ) : (
                  <span>{t("accounting.expenses.filters.toDate")}</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={filters.dateTo}
                onSelect={(date) => handleFilterChange("dateTo", date)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* Category */}
        <div className="space-y-2">
          <Label>{t("accounting.expenses.filters.category")}</Label>
          <Select
            value={filters.categoryId}
            onValueChange={(value) => handleFilterChange("categoryId", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder={t("accounting.expenses.filters.allCategories")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("accounting.expenses.filters.allCategories")}</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {isRTL ? cat.name_ar : cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Status */}
        <div className="space-y-2">
          <Label>{t("accounting.expenses.filters.status")}</Label>
          <Select
            value={filters.status}
            onValueChange={(value) => handleFilterChange("status", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder={t("accounting.expenses.filters.allStatuses")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("accounting.expenses.filters.allStatuses")}</SelectItem>
              {statuses.map((status) => (
                <SelectItem key={status} value={status}>
                  {t(`accounting.expenses.status.${status}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Min Amount */}
        <div className="space-y-2">
          <Label>{t("accounting.expenses.filters.minAmount")}</Label>
          <Input
            type="number"
            value={filters.minAmount || ""}
            onChange={(e) =>
              handleFilterChange("minAmount", e.target.value ? parseFloat(e.target.value) : undefined)
            }
            placeholder={t("accounting.expenses.filters.minAmount")}
          />
        </div>

        {/* Max Amount */}
        <div className="space-y-2">
          <Label>{t("accounting.expenses.filters.maxAmount")}</Label>
          <Input
            type="number"
            value={filters.maxAmount || ""}
            onChange={(e) =>
              handleFilterChange("maxAmount", e.target.value ? parseFloat(e.target.value) : undefined)
            }
            placeholder={t("accounting.expenses.filters.maxAmount")}
          />
        </div>
      </div>

      {/* Search */}
      <div className="space-y-2">
        <Label>{t("accounting.expenses.filters.search")}</Label>
        <Input
          value={filters.search || ""}
          onChange={(e) => handleFilterChange("search", e.target.value)}
          placeholder={t("accounting.expenses.filters.search")}
        />
      </div>
    </div>
  );
}
