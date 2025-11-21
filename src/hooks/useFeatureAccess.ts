import { useState, useEffect } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { featuresApi, FeaturePermissions } from "@/api/featuresApi";

interface UseFeatureAccessReturn {
  hasAccess: boolean;
  permissions: FeaturePermissions;
  loading: boolean;
  checkAccess: () => Promise<void>;
}

export const useFeatureAccess = (featureKey: string): UseFeatureAccessReturn => {
  const { user, organizationId } = useAuthStore();
  const [hasAccess, setHasAccess] = useState(false);
  const [permissions, setPermissions] = useState<FeaturePermissions>({
    canView: false,
    canCreate: false,
    canEdit: false,
    canDelete: false,
    canApprove: false,
  });
  const [loading, setLoading] = useState(true);

  const checkAccess = async () => {
    if (!user || !organizationId) {
      setHasAccess(false);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const result = await featuresApi.getFeaturePermissions(featureKey);

      setHasAccess(result.hasAccess);
      setPermissions(
        result.permissions || {
          canView: false,
          canCreate: false,
          canEdit: false,
          canDelete: false,
          canApprove: false,
        }
      );
    } catch (error) {
      console.error("Error checking feature access:", error);

      // During development we allow module access even if the feature check fails
      if (import.meta.env.MODE !== "production") {
        setHasAccess(true);
        setPermissions({
          canView: true,
          canCreate: true,
          canEdit: true,
          canDelete: true,
          canApprove: true,
        });
      } else {
        setHasAccess(false);
        setPermissions({
          canView: false,
          canCreate: false,
          canEdit: false,
          canDelete: false,
          canApprove: false,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAccess();
  }, [user, organizationId, featureKey]);

  return { hasAccess, permissions, loading, checkAccess };
};
