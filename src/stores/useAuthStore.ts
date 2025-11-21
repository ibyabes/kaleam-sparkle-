import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '@/types';
import { authApi } from '@/api/authApi';
import { LoginDto, RegisterDto } from '@/types';

interface AuthState {
  token: string | null;
  user: User | null;
  organizationId: string | null;
  permissions: string[];
  loading: boolean;
  login: (credentials: LoginDto) => Promise<void>;
  register: (userData: RegisterDto) => Promise<void>;
  logout: () => void;
  loadFromStorage: () => void;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  hasPermission: (permission: string) => boolean;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      organizationId: null,
      permissions: [],
      loading: false,

      login: async (credentials: LoginDto) => {
        set({ loading: true });
        try {
          const response = await authApi.login(credentials);
          set({
            token: response.accessToken,
            user: response.user,
            organizationId: response.user.organizationId || null,
            permissions: response.permissions || [],
            loading: false,
          });
          // Also store in localStorage for apiClient interceptor
          localStorage.setItem('auth_token', response.accessToken);
          localStorage.setItem('auth_user', JSON.stringify(response.user));
          localStorage.setItem('auth_permissions', JSON.stringify(response.permissions || []));
          if (response.user.organizationId) {
            localStorage.setItem('auth_organizationId', response.user.organizationId);
          }
        } catch (error: any) {
          set({ loading: false });
          // Re-throw with better error message
          throw new Error(error?.response?.data?.message || error?.message || 'Login failed');
        }
      },

      register: async (userData: RegisterDto) => {
        set({ loading: true });
        try {
          const response = await authApi.register(userData);
          // Register now returns LoginResponse with accessToken (auto-login)
          set({
            token: response.accessToken,
            user: response.user,
            organizationId: response.user.organizationId || null,
            permissions: response.permissions || [],
            loading: false,
          });
          // Also store in localStorage for apiClient interceptor
          localStorage.setItem('auth_token', response.accessToken);
          localStorage.setItem('auth_user', JSON.stringify(response.user));
          localStorage.setItem('auth_permissions', JSON.stringify(response.permissions || []));
          if (response.user.organizationId) {
            localStorage.setItem('auth_organizationId', response.user.organizationId);
          }
        } catch (error: any) {
          set({ loading: false });
          // Re-throw with better error message
          throw new Error(error?.response?.data?.message || error?.message || 'Registration failed');
        }
      },

      logout: () => {
        set({
          token: null,
          user: null,
          organizationId: null,
          permissions: [],
        });
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        localStorage.removeItem('auth_organizationId');
        localStorage.removeItem('auth_permissions');
      },

      loadFromStorage: () => {
        const token = localStorage.getItem('auth_token');
        const userStr = localStorage.getItem('auth_user');
        const orgId = localStorage.getItem('auth_organizationId');
        const permissionsStr = localStorage.getItem('auth_permissions');

        if (token && userStr) {
          try {
            const user = JSON.parse(userStr);
            const permissions = permissionsStr ? JSON.parse(permissionsStr) : [];
            set({
              token,
              user,
              organizationId: orgId || user.organizationId || null,
              permissions,
            });
          } catch (error) {
            console.error('Failed to parse user from storage:', error);
            useAuthStore.getState().logout();
          }
        }
      },

      setUser: (user: User) => {
        set({ user, organizationId: user.organizationId || null });
        localStorage.setItem('auth_user', JSON.stringify(user));
        if (user.organizationId) {
          localStorage.setItem('auth_organizationId', user.organizationId);
        }
      },

      setToken: (token: string) => {
        set({ token });
        localStorage.setItem('auth_token', token);
      },

      hasPermission: (permission: string) => {
        const state = get();
        // Admin has all permissions
        if (state.user?.role === 'admin') {
          return true;
        }
        return state.permissions.includes(permission);
      },

      isAdmin: () => {
        const state = get();
        return state.user?.role === 'admin';
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        organizationId: state.organizationId,
        permissions: state.permissions,
      }),
    }
  )
);

