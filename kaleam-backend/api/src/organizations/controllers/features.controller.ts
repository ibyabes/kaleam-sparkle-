import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { FeaturesService, FeaturePermissions } from '../services/features.service';
import { FeatureKey } from '../entities/organization-feature.entity';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
    role: string;
    organizationId: string | null;
  };
}

@Controller('features')
@UseGuards(JwtAuthGuard)
export class FeaturesController {
  constructor(private readonly featuresService: FeaturesService) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  @Get('check/:featureKey')
  async checkFeatureAccess(
    @Param('featureKey') featureKey: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    const userRole = req.user.role;

    const result = await this.featuresService.getFeaturePermissions(
      organizationId,
      featureKey as FeatureKey,
      userRole,
    );

    return result;
  }

  @Get('permissions/:featureKey')
  async getFeaturePermissions(
    @Param('featureKey') featureKey: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    const userRole = req.user.role;

    const result = await this.featuresService.getFeaturePermissions(
      organizationId,
      featureKey as FeatureKey,
      userRole,
    );

    return result;
  }
}

