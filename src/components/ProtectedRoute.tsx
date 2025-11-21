import { Navigate } from "react-router-dom";
import { useAuthStore } from "@/stores/useAuthStore";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token, user, loading, loadFromStorage, organizationId } = useAuthStore();
  const [authRestored, setAuthRestored] = useState(false);

  useEffect(() => {
    // Wait for auth to be restored from storage
    if (!token && !user && !loading) {
      loadFromStorage();
      // Give it a moment to restore auth state
      const timer = setTimeout(() => {
        setAuthRestored(true);
      }, 200);
      return () => clearTimeout(timer);
    } else if (token || user) {
      // Auth is loaded, mark as restored
      setAuthRestored(true);
    }
  }, [token, user, loading, loadFromStorage]);

  // Show loading while restoring auth or if still loading
  // Also wait if we have auth but no organizationId (might be loading)
  if (loading || !authRestored || (token && user && !organizationId)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-muted">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!token || !user) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
}
