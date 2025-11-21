import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AccountFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  accountType: string;
  onAccountTypeChange: (value: string) => void;
}

const accountTypes = ["all", "asset", "liability", "equity", "revenue", "expense"] as const;

export function AccountFilters({
  searchQuery,
  onSearchChange,
  accountType,
  onAccountTypeChange,
}: AccountFiltersProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col sm:flex-row gap-4">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={t("accounting.accounts.searchPlaceholder")}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>
      <Select value={accountType} onValueChange={onAccountTypeChange}>
        <SelectTrigger className="w-full sm:w-[200px]">
          <SelectValue placeholder={t("accounting.accounts.filterByType")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t("accounting.accounts.allTypes")}</SelectItem>
          {accountTypes.slice(1).map((type) => (
            <SelectItem key={type} value={type}>
              {t(`accounting.accounts.types.${type}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
