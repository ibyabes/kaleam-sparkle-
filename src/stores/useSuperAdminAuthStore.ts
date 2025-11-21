import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SuperAdminUser {
  id: string;
  email: string;
}

interface SuperAdminAuthState {
  token: string | null;
  adminUser: SuperAdminUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loadFromStorage: () => void;
  setToken: (token: string) => void;
  setAdminUser: (adminUser: SuperAdminUser) => void;
}

export const useSuperAdminAuthStore = create<SuperAdminAuthState>()(
  persist(
    (set, get) => ({
      token: null,
      adminUser: null,
      loading: false,

      login: async (email: string, password: string) => {
        set({ loading: true });
        try {
          const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
          const response = await fetch(`${apiUrl}/super-admin/auth/login`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
          });

          if (!response.ok) {
            let errorMessage = 'Login failed';
            try {
              const error = await response.json();
              errorMessage = error.message || error.error || 'Invalid credentials';
            } catch {
              if (response.status === 401) {
                errorMessage = 'Invalid email or password';
              } else if (response.status === 500) {
                errorMessage = 'Server error. Please try again later.';
              } else {
                errorMessage = `Login failed (${response.status})`;
              }
            }
            set({ loading: false });
            throw new Error(errorMessage);
          }

          const data = await response.json();
          set({
            token: data.accessToken,
            adminUser: data.admin,
            loading: false,
          });
          // Store separately for super admin API client
          localStorage.setItem('superAdminToken', data.accessToken);
          localStorage.setItem('superAdminUser', JSON.stringify(data.admin));
        } catch (error: any) {
          set({ loading: false });
          // If it's already an Error with a message, re-throw it
          if (error instanceof Error) {
            throw error;
          }
          // Otherwise, create a new error
          throw new Error(error?.message || 'Login failed. Please check your connection and try again.');
        }
      },

      logout: () => {
        set({
          token: null,
          adminUser: null,
        });
        localStorage.removeItem('superAdminToken');
        localStorage.removeItem('superAdminUser');
      },

      loadFromStorage: () => {
        const token = localStorage.getItem('superAdminToken');
        const userStr = localStorage.getItem('superAdminUser');

        if (token && userStr) {
          try {
            const adminUser = JSON.parse(userStr);
            set({
              token,
              adminUser,
            });
          } catch (error) {
            console.error('Failed to parse super admin user from storage:', error);
            useSuperAdminAuthStore.getState().logout();
          }
        }
      },

      setToken: (token: string) => {
        set({ token });
        localStorage.setItem('superAdminToken', token);
      },

      setAdminUser: (adminUser: SuperAdminUser) => {
        set({ adminUser });
        localStorage.setItem('superAdminUser', JSON.stringify(adminUser));
      },
    }),
    {
      name: 'super-admin-storage',
      partialize: (state) => ({
        token: state.token,
        adminUser: state.adminUser,
      }),
    }
  )
);

