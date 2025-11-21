import { ReactNode, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSuperAdminAuthStore } from "@/stores/useSuperAdminAuthStore";

interface SuperAdminProtectedRouteProps {
  children: ReactNode;
}

export function SuperAdminProtectedRoute({ children }: SuperAdminProtectedRouteProps) {
  const { token, loadFromStorage } = useSuperAdminAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    loadFromStorage();
    if (!token) {
      navigate("/super-admin/login");
    }
  }, [token, navigate, loadFromStorage]);

  if (!token) {
    return null;
  }

  return <>{children}</>;
}

