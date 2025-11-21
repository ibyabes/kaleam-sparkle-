import superAdminApiClient from './superAdminApiClient';

export interface SuperAdminLoginResponse {
  accessToken: string;
  admin: {
    id: string;
    email: string;
  };
}

export interface DashboardStats {
  totalOrganizations: number;
  activeOrganizations: number;
  suspendedOrganizations: number;
  totalUsers: number;
  totalSubscriptions: number;
  activeSubscriptions: number;
  expiredSubscriptions: number;
  recentSignups: Array<{
    id: string;
    name: string;
    country: string | null;
    createdAt: string;
  }>;
}

export interface Organization {
  id: string;
  name: string;
  code: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  country: string | null;
  isActive: boolean;
  subscriptionId: string | null;
  subscriptionExpiresAt: string | null;
  subscription?: Subscription;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationDetail extends Organization {
  stats: {
    usersCount: number;
    workOrdersCount: number;
    invoicesCount: number;
    paymentsCount: number;
    loyaltyCardsCount: number;
    servicesCount: number;
  };
}

export interface Subscription {
  id: string;
  name: string;
  description: string | null;
  price: number;
  workOrderLimit: number | null;
  usersLimit: number | null;
  features: Record<string, any> | null;
  limitations: Record<string, any> | null;
  status: 'active' | 'paused' | 'expired';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationUser {
  id: string;
  email: string;
  fullName: string;
  roleEnum: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface OrganizationFeature {
  id: string;
  organizationId: string;
  featureKey: string;
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export const superAdminApi = {
  // Auth
  login: async (email: string, password: string): Promise<SuperAdminLoginResponse> => {
    const response = await superAdminApiClient.post('/super-admin/auth/login', {
      email,
      password,
    });
    return response.data;
  },

  // Dashboard
  getDashboardStats: async (): Promise<DashboardStats> => {
    const response = await superAdminApiClient.get('/super-admin/dashboard');
    return response.data;
  },

  // Organizations
  getOrganizations: async (): Promise<Organization[]> => {
    const response = await superAdminApiClient.get('/super-admin/organizations');
    return response.data;
  },

  getOrganizationById: async (id: string): Promise<OrganizationDetail> => {
    const response = await superAdminApiClient.get(`/super-admin/organizations/${id}`);
    return response.data;
  },

  updateOrganizationStatus: async (id: string, isActive: boolean): Promise<Organization> => {
    const response = await superAdminApiClient.patch(`/super-admin/organizations/${id}/status`, {
      isActive,
    });
    return response.data;
  },

  assignSubscription: async (id: string, subscriptionId: string, expiresAt?: string): Promise<Organization> => {
    const response = await superAdminApiClient.patch(`/super-admin/organizations/${id}/subscription`, {
      subscriptionId,
      expiresAt,
    });
    return response.data;
  },

  deleteOrganization: async (id: string): Promise<void> => {
    await superAdminApiClient.delete(`/super-admin/organizations/${id}`);
  },

  // Users
  getOrganizationUsers: async (organizationId: string): Promise<OrganizationUser[]> => {
    const response = await superAdminApiClient.get(`/super-admin/organizations/${organizationId}/users`);
    return response.data;
  },

  getOrganizationFeatures: async (organizationId: string): Promise<OrganizationFeature[]> => {
    const response = await superAdminApiClient.get(`/super-admin/organizations/${organizationId}/features`);
    return response.data;
  },

  toggleOrganizationFeature: async (
    organizationId: string,
    featureKey: string,
    isEnabled: boolean
  ): Promise<OrganizationFeature> => {
    const response = await superAdminApiClient.patch(
      `/super-admin/organizations/${organizationId}/features/${featureKey}`,
      { isEnabled }
    );
    return response.data;
  },

  // Subscriptions
  getSubscriptions: async (): Promise<Subscription[]> => {
    const response = await superAdminApiClient.get('/super-admin/subscriptions');
    return response.data;
  },

  getSubscriptionById: async (id: string): Promise<Subscription> => {
    const response = await superAdminApiClient.get(`/super-admin/subscriptions/${id}`);
    return response.data;
  },

  createSubscription: async (data: {
    name: string;
    description?: string;
    price: number;
    workOrderLimit?: number;
    usersLimit?: number;
    features?: Record<string, any>;
    limitations?: Record<string, any>;
    status?: 'active' | 'paused' | 'expired';
  }): Promise<Subscription> => {
    const response = await superAdminApiClient.post('/super-admin/subscriptions', data);
    return response.data;
  },

  updateSubscription: async (id: string, data: Partial<Subscription>): Promise<Subscription> => {
    const response = await superAdminApiClient.patch(`/super-admin/subscriptions/${id}`, data);
    return response.data;
  },

  deleteSubscription: async (id: string): Promise<void> => {
    await superAdminApiClient.delete(`/super-admin/subscriptions/${id}`);
  },

  // Features
  toggleOrganizationFeature: async (
    organizationId: string,
    featureKey: string,
    isEnabled: boolean,
  ): Promise<any> => {
    const response = await superAdminApiClient.patch(
      `/super-admin/organizations/${organizationId}/features/${featureKey}`,
      { isEnabled },
    );
    return response.data;
  },

  getOrganizationFeatures: async (organizationId: string): Promise<any[]> => {
    const response = await superAdminApiClient.get(
      `/super-admin/organizations/${organizationId}/features`,
    );
    return response.data;
  },
};
