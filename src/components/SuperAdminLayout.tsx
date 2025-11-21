import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { SuperAdminSidebar } from "@/components/SuperAdminSidebar";
import { useSuperAdminAuthStore } from "@/stores/useSuperAdminAuthStore";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface SuperAdminLayoutProps {
  children: ReactNode;
}

export function SuperAdminLayout({ children }: SuperAdminLayoutProps) {
  const { logout } = useSuperAdminAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/super-admin/login");
  };

  return (
    <div className="min-h-screen bg-white text-black">
      <SidebarProvider defaultOpen={true}>
        <div className="flex min-h-screen w-full">
          <SuperAdminSidebar side="left" />
          
          <div className="flex-1 flex flex-col">
            {/* Header */}
            <header className="h-14 border-b border-black bg-white flex items-center justify-between px-4 sticky top-0 z-50">
              <div className="flex items-center gap-2">
                <SidebarTrigger />
                <h1 className="text-lg font-bold">Super Admin Panel</h1>
              </div>
              
              <div className="flex items-center gap-2">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleLogout}
                  className="text-black hover:bg-gray-100"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 bg-white p-6">
              {children}
            </main>
          </div>
        </div>
      </SidebarProvider>
    </div>
  );
}

