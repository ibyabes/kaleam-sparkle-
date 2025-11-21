import { useState } from "react";
import { Home, ClipboardList, Wrench, Users, MoreHorizontal, FileText, Settings, X, Calculator, Receipt, Wallet, Package, Warehouse } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

const MobileNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const navItems = [
    {
      icon: Home,
      label: t("dashboard.title"),
      path: "/dashboard",
    },
    {
      icon: ClipboardList,
      label: t("dashboard.workOrders.title"),
      path: "/work-orders",
    },
    {
      icon: Users,
      label: t("dashboard.customers.title"),
      path: "/customers",
    },
    {
      icon: Wrench,
      label: t("settings.services.title"),
      path: "/settings",
    },
  ];

  const moreItems = [
    {
      icon: Package,
      label: t("sidebar.inventory"),
      path: "/inventory/items",
    },
    {
      icon: Warehouse,
      label: t("sidebar.warehouses"),
      path: "/inventory/warehouses",
    },
    {
      icon: FileText,
      label: t("dashboard.invoices"),
      path: "/invoices",
    },
    {
      icon: Calculator,
      label: t("sidebar.accounts"),
      path: "/accounts",
    },
    {
      icon: Receipt,
      label: t("sidebar.transactions"),
      path: "/transactions",
    },
    {
      icon: Wallet,
      label: t("sidebar.expenses"),
      path: "/expenses",
    },
    {
      icon: Settings,
      label: t("sidebar.settings"),
      path: "/settings",
    },
  ];

  const handleNavigation = (path: string) => {
    navigate(path);
    setIsMoreOpen(false);
  };

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border lg:hidden">
        <div className="flex items-center justify-around h-16 px-2">
          {navItems.map((item, index) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;

            return (
              <button
                key={index}
                onClick={() => navigate(item.path)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-xl transition-all",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <div
                  className={cn(
                    "p-2 rounded-full transition-all",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-transparent"
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
          
          {/* More button */}
          <button
            onClick={() => setIsMoreOpen(true)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-xl transition-all",
              "text-muted-foreground hover:text-foreground"
            )}
          >
            <div className="p-2 rounded-full transition-all bg-transparent">
              <MoreHorizontal className="h-5 w-5" />
            </div>
            <span className="text-[10px] font-medium">{t("common.more")}</span>
          </button>
        </div>
      </nav>

      {/* More menu sheet */}
      <Sheet open={isMoreOpen} onOpenChange={setIsMoreOpen}>
        <SheetContent side="bottom" className="h-auto max-h-[80vh]">
          <SheetHeader className="mb-4">
            <SheetTitle className="text-right">{t("common.more")}</SheetTitle>
          </SheetHeader>
          
          <div className="grid gap-2">
            {moreItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <Button
                  key={index}
                  variant={isActive ? "default" : "outline"}
                  className="w-full justify-start h-14 text-base"
                  onClick={() => handleNavigation(item.path)}
                >
                  <Icon className="h-5 w-5 ml-3" />
                  <span className="flex-1 text-right">{item.label}</span>
                </Button>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};

export default MobileNav;
