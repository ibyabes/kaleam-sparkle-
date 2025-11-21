import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { useAuthStore } from "@/stores/useAuthStore";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import MobileNav from "@/components/MobileNav";
import { useDirection } from "@/hooks/useDirection";
import carWashLogo from "@/assets/car-wash-logo.png";
import { NotificationBell } from "@/components/NotificationBell";

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { isRTL } = useDirection();

  const handleLogout = () => {
    logout();
    navigate("/auth");
  };

  return (
    <>
      {/* Mobile Layout - Hidden on desktop */}
      <div className="lg:hidden" dir={isRTL ? "rtl" : "ltr"}>
        {/* Mobile Header */}
        <header className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
          <div className="container flex h-14 items-center justify-between px-4">
            <img 
              src={carWashLogo} 
              alt="Car Wash Logo" 
              className="h-8 w-auto object-contain"
            />
            <LanguageSwitcher />
          </div>
        </header>
        
        {/* Main Content */}
        <main className="pb-16">
          {children}
        </main>
        
        {/* Mobile Navigation */}
        <MobileNav />
      </div>

      {/* Desktop Layout - Hidden on mobile */}
      <div className="hidden lg:block">
        <SidebarProvider defaultOpen={true}>
          <div className="flex min-h-screen w-full" dir={isRTL ? "rtl" : "ltr"}>
            <AppSidebar side={isRTL ? "right" : "left"} />
            
            <div className="flex-1 flex flex-col">
              {/* Header */}
              <header className="h-14 border-b bg-background flex items-center justify-between px-4 sticky top-0 z-50">
                <div className="flex items-center gap-2">
                  <SidebarTrigger />
                  <img 
                    src={carWashLogo} 
                    alt="Car Wash Logo" 
                    className="h-8 w-auto object-contain"
                  />
                </div>
                
                <div className="flex items-center gap-2">
                  <NotificationBell />
                  <LanguageSwitcher />
                  <Button variant="ghost" size="sm" onClick={handleLogout}>
                    <LogOut className="h-4 w-4 mr-2" />
                    {t("common.logout")}
                  </Button>
                </div>
              </header>

              {/* Main Content */}
              <main className="flex-1">
                {children}
              </main>
            </div>
          </div>
        </SidebarProvider>
      </div>
    </>
  );
}
