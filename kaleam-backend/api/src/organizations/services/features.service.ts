import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrganizationFeature, FeatureKey } from '../entities/organization-feature.entity';
import { Organization } from '../entities/organization.entity';
import { UserRole } from '../../auth/entities/user.entity';

export interface FeaturePermissions {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApprove: boolean;
}

@Injectable()
export class FeaturesService {
  constructor(
    @InjectRepository(OrganizationFeature)
    private organizationFeatureRepository: Repository<OrganizationFeature>,
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
  ) {}

  /**
   * Check if organization has access to a feature
   */
  async hasFeatureAccess(
    organizationId: string,
    featureKey: FeatureKey,
  ): Promise<boolean> {
    const feature = await this.organizationFeatureRepository.findOne({
      where: { organizationId, featureKey, isEnabled: true },
    });

    return !!feature;
  }

  /**
   * Get feature permissions for a user
   * In development mode, all features are enabled by default
   * In production, check organization_features table
   */
  async getFeaturePermissions(
    organizationId: string,
    featureKey: FeatureKey,
    userRole: string,
  ): Promise<{ hasAccess: boolean; permissions: FeaturePermissions }> {
    // Admins have all permissions
    if (userRole === UserRole.ADMIN || userRole === 'admin') {
      return {
        hasAccess: true,
        permissions: {
          canView: true,
          canCreate: true,
          canEdit: true,
          canDelete: true,
          canApprove: true,
        },
      };
    }

    // Check if organization exists
    const organization = await this.organizationRepository.findOne({
      where: { id: organizationId },
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID "${organizationId}" not found`);
    }

    // Create feature record if it doesn't exist so modules are enabled by default
    let feature = await this.organizationFeatureRepository.findOne({
      where: { organizationId, featureKey },
    });

    if (!feature) {
      feature = this.organizationFeatureRepository.create({
        organizationId,
        featureKey,
        isEnabled: true, // default on for all organizations
      });
      await this.organizationFeatureRepository.save(feature);
    }

    // If feature was explicitly disabled, respect the toggle
    if (!feature.isEnabled) {
      return {
        hasAccess: false,
        permissions: {
          canView: false,
          canCreate: false,
          canEdit: false,
          canDelete: false,
          canApprove: false,
        },
      };
    }

    // Check if feature is enabled
    const isEnabledFeature = await this.organizationFeatureRepository.findOne({
      where: { organizationId, featureKey, isEnabled: true },
    });

    if (!isEnabledFeature) {
      return {
        hasAccess: false,
        permissions: {
          canView: false,
          canCreate: false,
          canEdit: false,
          canDelete: false,
          canApprove: false,
        },
      };
    }

    // Default permissions based on role
    const permissions: FeaturePermissions = {
      canView: true,
      canCreate: userRole === UserRole.ADMIN || userRole === UserRole.MANAGER || userRole === 'admin' || userRole === 'manager',
      canEdit: userRole === UserRole.ADMIN || userRole === UserRole.MANAGER || userRole === 'admin' || userRole === 'manager',
      canDelete: userRole === UserRole.ADMIN || userRole === 'admin',
      canApprove: userRole === UserRole.ADMIN || userRole === UserRole.MANAGER || userRole === 'admin' || userRole === 'manager',
    };

    return {
      hasAccess: true,
      permissions,
    };
  }

  /**
   * Enable or disable a feature for an organization
   */
  async toggleFeature(
    organizationId: string,
    featureKey: FeatureKey,
    isEnabled: boolean,
  ): Promise<OrganizationFeature> {
    let feature = await this.organizationFeatureRepository.findOne({
      where: { organizationId, featureKey },
    });

    if (!feature) {
      feature = this.organizationFeatureRepository.create({
        organizationId,
        featureKey,
        isEnabled,
      });
    } else {
      feature.isEnabled = isEnabled;
    }

    return this.organizationFeatureRepository.save(feature);
  }

  /**
   * Get all features for an organization
   */
  async getOrganizationFeatures(organizationId: string): Promise<OrganizationFeature[]> {
    return this.organizationFeatureRepository.find({
      where: { organizationId },
      order: { featureKey: 'ASC' },
    });
  }

  /**
   * Enable accounting_system for all existing organizations (development script)
   */
  async enableAccountingForAllOrganizations(): Promise<number> {
    const organizations = await this.organizationRepository.find({
      select: ['id'],
    });

    let count = 0;
    for (const org of organizations) {
      let feature = await this.organizationFeatureRepository.findOne({
        where: { organizationId: org.id, featureKey: FeatureKey.ACCOUNTING_SYSTEM },
      });

      if (!feature) {
        feature = this.organizationFeatureRepository.create({
          organizationId: org.id,
          featureKey: FeatureKey.ACCOUNTING_SYSTEM,
          isEnabled: true,
        });
        await this.organizationFeatureRepository.save(feature);
        count++;
      } else if (!feature.isEnabled) {
        feature.isEnabled = true;
        await this.organizationFeatureRepository.save(feature);
        count++;
      }
    }

    return count;
  }
}
