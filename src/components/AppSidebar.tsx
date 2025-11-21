import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  ClipboardList,
  Plus,
  Settings,
  Users,
  FileText,
  Calculator,
  Receipt,
  Wallet,
  Gift,
  Package,
  Warehouse,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const mainItems = [
  { title: "sidebar.dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "sidebar.workOrders", url: "/work-orders", icon: ClipboardList },
  { title: "sidebar.createOrder", url: "/work-orders/create", icon: Plus },
  { title: "sidebar.invoices", url: "/invoices", icon: FileText },
  { title: "sidebar.customers", url: "/customers", icon: Users },
  { title: "sidebar.loyaltyCards", url: "/loyalty-cards", icon: Gift },
  { title: "sidebar.inventory", url: "/inventory/items", icon: Package },
  { title: "sidebar.warehouses", url: "/inventory/warehouses", icon: Warehouse },
];

const accountingItems = [
  { title: "sidebar.accounts", url: "/accounts", icon: Calculator },
  { title: "sidebar.transactions", url: "/transactions", icon: Receipt },
  { title: "sidebar.expenses", url: "/expenses", icon: Wallet },
];

const managementItems = [
  { title: "sidebar.settings", url: "/settings", icon: Settings },
];

interface AppSidebarProps {
  side?: "left" | "right";
}

export function AppSidebar({ side = "left" }: AppSidebarProps) {
  const { state } = useSidebar();
  const location = useLocation();
  const { t } = useTranslation();
  const currentPath = location.pathname;
  const isCollapsed = state === "collapsed";

  const isActive = (path: string) => {
    if (path === "/work-orders") {
      return currentPath === path || currentPath.startsWith("/work-orders/");
    }
    if (path === "/invoices") {
      return currentPath === path || currentPath.startsWith("/invoices/");
    }
    if (path === "/inventory/items") {
      return currentPath === path || currentPath.startsWith("/inventory/items");
    }
    if (path === "/inventory/warehouses") {
      return currentPath === path || currentPath.startsWith("/inventory/warehouses");
    }
    return currentPath === path;
  };

  return (
    <Sidebar className={isCollapsed ? "w-16" : "w-64"} collapsible="icon" side={side}>
      <SidebarContent>
        {/* Main Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel>{t("sidebar.main")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainItems.map((item) => {
                const active = isActive(item.url);
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild data-active={active}>
                      <NavLink
                        to={item.url}
                        className="hover:bg-accent"
                        activeClassName="bg-accent text-accent-foreground font-medium"
                      >
                        <item.icon className="h-4 w-4" />
                        {!isCollapsed && <span>{t(item.title)}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Accounting */}
        <SidebarGroup>
          <SidebarGroupLabel>{t("sidebar.accounting")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {accountingItems.map((item) => {
                const active = isActive(item.url);
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild data-active={active}>
                      <NavLink
                        to={item.url}
                        className="hover:bg-accent"
                        activeClassName="bg-accent text-accent-foreground font-medium"
                      >
                        <item.icon className="h-4 w-4" />
                        {!isCollapsed && <span>{t(item.title)}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Management */}
        <SidebarGroup>
          <SidebarGroupLabel>{t("sidebar.management")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {managementItems.map((item) => {
                const active = isActive(item.url);
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild data-active={active}>
                      <NavLink
                        to={item.url}
                        className="hover:bg-accent"
                        activeClassName="bg-accent text-accent-foreground font-medium"
                      >
                        <item.icon className="h-4 w-4" />
                        {!isCollapsed && <span>{t(item.title)}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
