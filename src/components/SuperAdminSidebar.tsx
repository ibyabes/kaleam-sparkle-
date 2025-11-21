import { useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  Users,
  Settings,
  LogOut,
} from "lucide-react";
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
import { NavLink } from "@/components/NavLink";
import { useSuperAdminAuthStore } from "@/stores/useSuperAdminAuthStore";

const sidebarItems = [
  { title: "Dashboard", url: "/super-admin/dashboard", icon: LayoutDashboard },
  { title: "Organizations", url: "/super-admin/organizations", icon: Building2 },
  { title: "Subscriptions", url: "/super-admin/subscriptions", icon: CreditCard },
  { title: "System Settings", url: "/super-admin/settings", icon: Settings },
];

interface SuperAdminSidebarProps {
  side?: "left" | "right";
}

export function SuperAdminSidebar({ side = "left" }: SuperAdminSidebarProps) {
  const { state } = useSidebar();
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useSuperAdminAuthStore();
  const currentPath = location.pathname;
  const isCollapsed = state === "collapsed";

  const isActive = (path: string) => {
    if (path === "/super-admin/organizations") {
      return currentPath === path || currentPath.startsWith("/super-admin/organizations/");
    }
    return currentPath === path;
  };

  const handleLogout = () => {
    logout();
    navigate("/super-admin/login");
  };

  return (
    <Sidebar 
      className={`${isCollapsed ? "w-16" : "w-64"} bg-black text-white border-r border-gray-800`} 
      collapsible="icon" 
      side={side}
    >
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-gray-400">Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {sidebarItems.map((item) => {
                const active = isActive(item.url);
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton 
                      asChild 
                      data-active={active}
                      className={`${
                        active 
                          ? "bg-white text-black" 
                          : "text-white hover:bg-gray-900"
                      }`}
                    >
                      <NavLink
                        to={item.url}
                        className="flex items-center gap-2"
                        activeClassName="bg-white text-black"
                      >
                        <item.icon className="h-4 w-4" />
                        {!isCollapsed && <span>{item.title}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={handleLogout}
                  className="text-white hover:bg-gray-900"
                >
                  <LogOut className="h-4 w-4" />
                  {!isCollapsed && <span>Logout</span>}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

