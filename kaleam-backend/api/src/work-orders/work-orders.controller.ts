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
import { WorkOrdersService } from './work-orders.service';
import { CreateWorkOrderDto } from './dto/create-work-order.dto';
import { UpdateWorkOrderDto } from './dto/update-work-order.dto';
import { AddServiceDto } from './dto/add-service.dto';
import { ChangeStatusDto } from './dto/change-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import type { JwtPayload } from '../auth/strategies/jwt.strategy';

interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

@Controller('work-orders')
@UseGuards(JwtAuthGuard)
export class WorkOrdersController {
  constructor(private readonly workOrdersService: WorkOrdersService) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  @Post()
  create(@Body() createWorkOrderDto: CreateWorkOrderDto, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.workOrdersService.createWorkOrder(createWorkOrderDto, organizationId);
  }

  @Get()
  findAll(@Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.workOrdersService.findAll(organizationId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.workOrdersService.findOne(id, organizationId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateWorkOrderDto: UpdateWorkOrderDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    const userId = req.user.userId;
    return this.workOrdersService.updateWorkOrder(id, updateWorkOrderDto, organizationId, userId);
  }

  @Post(':id/services')
  addService(
    @Param('id') id: string,
    @Body() addServiceDto: AddServiceDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    const userId = req.user.userId;
    return this.workOrdersService.addServiceToWorkOrder(id, addServiceDto, organizationId, userId);
  }

  @Post(':id/status')
  changeStatus(
    @Param('id') id: string,
    @Body() changeStatusDto: ChangeStatusDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    const userId = req.user.userId;
    return this.workOrdersService.changeStatus(id, changeStatusDto.status, organizationId, userId);
  }

  @Get(':id/history')
  getHistory(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.workOrdersService.getHistory(id, organizationId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.workOrdersService.softDelete(id, organizationId);
  }
}

