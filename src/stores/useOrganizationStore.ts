import { create } from 'zustand';
import { organizationsApi } from '@/api/organizationsApi';
import { Organization, UpdateOrganizationDto } from '@/types';

interface OrganizationState {
  organization: Organization | null;
  loading: boolean;
  error: string | null;
  fetchOrganization: () => Promise<void>;
  updateOrganization: (id: string, data: UpdateOrganizationDto) => Promise<Organization>;
  clearOrganization: () => void;
}

export const useOrganizationStore = create<OrganizationState>((set) => ({
  organization: null,
  loading: false,
  error: null,

  fetchOrganization: async () => {
    set({ loading: true, error: null });
    try {
      const organization = await organizationsApi.getMyOrganization();
      set({ organization, loading: false, error: null });
    } catch (error: any) {
      console.error('Error fetching organization:', error);
      // Don't set error if user just doesn't have an organization yet
      const errorMessage = error?.response?.data?.message || error?.message || 'Failed to load organization';
      set({
        error: errorMessage,
        loading: false,
        organization: null,
      });
      // Don't throw - allow component to handle gracefully
    }
  },

  updateOrganization: async (id: string, data: UpdateOrganizationDto) => {
    set({ loading: true, error: null });
    try {
      const updated = await organizationsApi.update(id, data);
      set({ organization: updated, loading: false });
      return updated;
    } catch (error: any) {
      console.error('Error updating organization:', error);
      set({
        error: error?.message || 'Failed to update organization',
        loading: false,
      });
      throw error;
    }
  },

  clearOrganization: () => {
    set({ organization: null, error: null });
  },
}));

