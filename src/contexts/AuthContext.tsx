// AuthContext is now a wrapper around useAuthStore for backward compatibility
// All auth logic has been moved to useAuthStore which uses the NestJS API
import { createContext, useContext, type ReactNode } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { User } from "@/types";

interface AuthContextType {
  user: User | null;
  session: { accessToken: string | null } | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, userData: any) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  let authState;
  try {
    authState = useAuthStore();
  } catch (error) {
    console.error("Error accessing auth store:", error);
    // Return a fallback provider
    return (
      <AuthContext.Provider
        value={{
          user: null,
          session: null,
          loading: false,
          signIn: async () => {
            throw new Error("Auth store not available");
          },
          signUp: async () => {
            throw new Error("Auth store not available");
          },
          signOut: async () => {},
        }}
      >
        {children}
      </AuthContext.Provider>
    );
  }

  const { user, token, loading, login, register, logout } = authState;

  const signIn = async (email: string, password: string) => {
    await login({ email, password });
  };

  const signUp = async (email: string, password: string, userData: any) => {
    await register({
      email,
      password,
      fullName: userData?.fullName || userData?.name || email.split('@')[0],
      role: userData?.role,
      organizationId: userData?.organizationId,
    });
  };

  const signOut = async () => {
    logout();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session: token ? { accessToken: token } : null,
        loading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
