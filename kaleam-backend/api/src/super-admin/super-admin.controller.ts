import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminService } from './super-admin.service';
import { SuperAdminAuthGuard } from './guards/super-admin-auth.guard';
import { SuperAdminLoginDto } from './dto/login.dto';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import { UpdateOrganizationStatusDto } from './dto/update-organization-status.dto';
import { AssignSubscriptionDto } from './dto/assign-subscription.dto';

@Controller('super-admin')
export class SuperAdminController {
  constructor(private readonly superAdminService: SuperAdminService) {}

  // AUTH
  @Post('auth/login')
  async login(@Body() loginDto: SuperAdminLoginDto) {
    return this.superAdminService.login(loginDto);
  }

  // DASHBOARD
  @Get('dashboard')
  @UseGuards(SuperAdminAuthGuard)
  async getDashboardStats() {
    return this.superAdminService.getDashboardStats();
  }

  // ORGANIZATIONS
  @Get('organizations')
  @UseGuards(SuperAdminAuthGuard)
  async getAllOrganizations() {
    return this.superAdminService.getAllOrganizations();
  }

  @Get('organizations/:id')
  @UseGuards(SuperAdminAuthGuard)
  async getOrganizationById(@Param('id') id: string) {
    return this.superAdminService.getOrganizationById(id);
  }

  @Patch('organizations/:id/status')
  @UseGuards(SuperAdminAuthGuard)
  async updateOrganizationStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrganizationStatusDto,
  ) {
    return this.superAdminService.updateOrganizationStatus(id, dto);
  }

  @Patch('organizations/:id/subscription')
  @UseGuards(SuperAdminAuthGuard)
  async assignSubscription(
    @Param('id') id: string,
    @Body() dto: AssignSubscriptionDto,
  ) {
    return this.superAdminService.assignSubscription(id, dto);
  }

  @Delete('organizations/:id')
  @UseGuards(SuperAdminAuthGuard)
  async deleteOrganization(@Param('id') id: string) {
    return this.superAdminService.deleteOrganization(id);
  }

  @Patch('organizations/:id/features/:featureKey')
  @UseGuards(SuperAdminAuthGuard)
  async toggleOrganizationFeature(
    @Param('id') id: string,
    @Param('featureKey') featureKey: string,
    @Body() body: { isEnabled: boolean },
  ) {
    return this.superAdminService.toggleOrganizationFeature(id, featureKey, body.isEnabled);
  }

  @Get('organizations/:id/features')
  @UseGuards(SuperAdminAuthGuard)
  async getOrganizationFeatures(@Param('id') id: string) {
    return this.superAdminService.getOrganizationFeatures(id);
  }

  // USERS
  @Get('organizations/:id/users')
  @UseGuards(SuperAdminAuthGuard)
  async getOrganizationUsers(@Param('id') id: string) {
    return this.superAdminService.getOrganizationUsers(id);
  }

  // SUBSCRIPTIONS
  @Get('subscriptions')
  @UseGuards(SuperAdminAuthGuard)
  async getAllSubscriptions() {
    return this.superAdminService.getAllSubscriptions();
  }

  @Get('subscriptions/:id')
  @UseGuards(SuperAdminAuthGuard)
  async getSubscriptionById(@Param('id') id: string) {
    return this.superAdminService.getSubscriptionById(id);
  }

  @Post('subscriptions')
  @UseGuards(SuperAdminAuthGuard)
  async createSubscription(@Body() dto: CreateSubscriptionDto) {
    return this.superAdminService.createSubscription(dto);
  }

  @Patch('subscriptions/:id')
  @UseGuards(SuperAdminAuthGuard)
  async updateSubscription(
    @Param('id') id: string,
    @Body() dto: UpdateSubscriptionDto,
  ) {
    return this.superAdminService.updateSubscription(id, dto);
  }

  @Delete('subscriptions/:id')
  @UseGuards(SuperAdminAuthGuard)
  async deleteSubscription(@Param('id') id: string) {
    return this.superAdminService.deleteSubscription(id);
  }
}

