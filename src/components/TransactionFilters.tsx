import { useState } from "react";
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, Filter, X } from "lucide-react";
import { format } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useIsMobile } from "@/hooks/use-mobile";

export interface TransactionFilters {
  dateFrom?: Date;
  dateTo?: Date;
  types: string[];
  accountId?: string;
  statuses: string[];
  amountFrom?: number;
  amountTo?: number;
  search?: string;
}

interface TransactionFiltersProps {
  filters: TransactionFilters;
  accounts: Array<{ id: string; account_name: string; account_name_ar: string }>;
  onFiltersChange: (filters: TransactionFilters) => void;
  onReset: () => void;
}

export function TransactionFilters({
  filters,
  accounts,
  onFiltersChange,
  onReset,
}: TransactionFiltersProps) {
  const { t, i18n } = useTranslation();
  const isMobile = useIsMobile();
  const [isOpen, setIsOpen] = useState(!isMobile);

  const transactionTypes = [
    "invoice_payment",
    "expense",
    "adjustment",
    "transfer",
    "opening_balance",
  ];

  const statuses = ["draft", "pending", "approved", "rejected"];

  const handleTypeToggle = (type: string) => {
    const newTypes = filters.types.includes(type)
      ? filters.types.filter((t) => t !== type)
      : [...filters.types, type];
    onFiltersChange({ ...filters, types: newTypes });
  };

  const handleStatusToggle = (status: string) => {
    const newStatuses = filters.statuses.includes(status)
      ? filters.statuses.filter((s) => s !== status)
      : [...filters.statuses, status];
    onFiltersChange({ ...filters, statuses: newStatuses });
  };

  const isRTL = i18n.language === "ar";

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="space-y-4">
      <div className="flex items-center justify-between">
        <CollapsibleTrigger asChild>
          <Button variant="outline" size="sm">
            <Filter className="w-4 h-4 mr-2" />
            {t("accounting.transactions.filters.title")}
          </Button>
        </CollapsibleTrigger>
        <Button variant="ghost" size="sm" onClick={onReset}>
          <X className="w-4 h-4 mr-2" />
          {t("accounting.transactions.filters.reset")}
        </Button>
      </div>

      <CollapsibleContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Date From */}
          <div className="space-y-2">
            <Label>{t("accounting.transactions.filters.from")}</Label>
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
                    format(filters.dateFrom, "dd/MM/yyyy", { locale: isRTL ? ar : enUS })
                  ) : (
                    <span>{t("accounting.transactions.filters.selectDate")}</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={filters.dateFrom}
                  onSelect={(date) =>
                    onFiltersChange({ ...filters, dateFrom: date })
                  }
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Date To */}
          <div className="space-y-2">
            <Label>{t("accounting.transactions.filters.to")}</Label>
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
                    format(filters.dateTo, "dd/MM/yyyy", { locale: isRTL ? ar : enUS })
                  ) : (
                    <span>{t("accounting.transactions.filters.selectDate")}</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={filters.dateTo}
                  onSelect={(date) =>
                    onFiltersChange({ ...filters, dateTo: date })
                  }
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Account */}
          <div className="space-y-2">
            <Label>{t("accounting.transactions.filters.account")}</Label>
            <Select
              value={filters.accountId || "all"}
              onValueChange={(value) =>
                onFiltersChange({
                  ...filters,
                  accountId: value === "all" ? undefined : value,
                })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {t("accounting.transactions.filters.allAccounts")}
                </SelectItem>
                {accounts.map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    {isRTL ? account.account_name_ar : account.account_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Search */}
          <div className="space-y-2">
            <Label>{t("accounting.transactions.filters.search")}</Label>
            <Input
              placeholder={t("accounting.transactions.filters.searchPlaceholder")}
              value={filters.search || ""}
              onChange={(e) =>
                onFiltersChange({ ...filters, search: e.target.value })
              }
            />
          </div>
        </div>

        {/* Transaction Types */}
        <div className="space-y-2">
          <Label>{t("accounting.transactions.filters.type")}</Label>
          <div className="flex flex-wrap gap-4">
            {transactionTypes.map((type) => (
              <div key={type} className="flex items-center space-x-2">
                <Checkbox
                  id={`type-${type}`}
                  checked={filters.types.includes(type)}
                  onCheckedChange={() => handleTypeToggle(type)}
                />
                <label
                  htmlFor={`type-${type}`}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  {t(`accounting.transactions.types.${type}`)}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Statuses */}
        <div className="space-y-2">
          <Label>{t("accounting.transactions.filters.status")}</Label>
          <div className="flex flex-wrap gap-4">
            {statuses.map((status) => (
              <div key={status} className="flex items-center space-x-2">
                <Checkbox
                  id={`status-${status}`}
                  checked={filters.statuses.includes(status)}
                  onCheckedChange={() => handleStatusToggle(status)}
                />
                <label
                  htmlFor={`status-${status}`}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  {t(`accounting.transactions.statuses.${status}`)}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Amount Range */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>{t("accounting.transactions.filters.amountFrom")}</Label>
            <Input
              type="number"
              placeholder="0"
              value={filters.amountFrom || ""}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  amountFrom: e.target.value ? Number(e.target.value) : undefined,
                })
              }
            />
          </div>
          <div className="space-y-2">
            <Label>{t("accounting.transactions.filters.amountTo")}</Label>
            <Input
              type="number"
              placeholder="0"
              value={filters.amountTo || ""}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  amountTo: e.target.value ? Number(e.target.value) : undefined,
                })
              }
            />
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
