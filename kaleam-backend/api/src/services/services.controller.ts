import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { CreateServiceGroupDto } from './dto/create-service-group.dto';
import { UpdateServiceGroupDto } from './dto/update-service-group.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
    role: string;
    organizationId: string | null;
  };
}

@Controller()
@UseGuards(JwtAuthGuard)
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  // Service Group routes
  @Post('service-groups')
  createServiceGroup(
    @Body() createServiceGroupDto: CreateServiceGroupDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.servicesService.createServiceGroup(createServiceGroupDto, organizationId);
  }

  @Get('service-groups')
  findAllServiceGroups(@Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.servicesService.findAllServiceGroups(organizationId);
  }

  @Patch('service-groups/:id')
  updateServiceGroup(
    @Param('id') id: string,
    @Body() updateServiceGroupDto: UpdateServiceGroupDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.servicesService.updateServiceGroup(id, updateServiceGroupDto, organizationId);
  }

  @Delete('service-groups/:id')
  removeServiceGroup(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.servicesService.softDeleteServiceGroup(id, organizationId);
  }

  // Service routes
  @Post('services')
  createService(
    @Body() createServiceDto: CreateServiceDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.servicesService.createService(createServiceDto, organizationId);
  }

  @Get('services')
  findAllServices(@Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.servicesService.findAllServices(organizationId);
  }

  @Get('services/:id')
  findOneService(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.servicesService.findOneService(id, organizationId);
  }

  @Patch('services/:id')
  updateService(
    @Param('id') id: string,
    @Body() updateServiceDto: UpdateServiceDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.servicesService.updateService(id, updateServiceDto, organizationId);
  }

  @Delete('services/:id')
  removeService(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.servicesService.softDeleteService(id, organizationId);
  }
}

