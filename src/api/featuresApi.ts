import apiClient from './apiClient';

export interface FeaturePermissions {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApprove: boolean;
}

export interface FeatureAccessResult {
  hasAccess: boolean;
  permissions: FeaturePermissions;
}

export const featuresApi = {
  async checkFeatureAccess(featureKey: string): Promise<FeatureAccessResult> {
    const { data } = await apiClient.get<FeatureAccessResult>(`/features/check/${featureKey}`);
    return data;
  },

  async getFeaturePermissions(featureKey: string): Promise<FeatureAccessResult> {
    const { data } = await apiClient.get<FeatureAccessResult>(`/features/permissions/${featureKey}`);
    return data;
  },
};

