import {
  Controller,
  Get,
  UseGuards,
  Request,
  Query,
  ForbiddenException,
  ParseDatePipe,
  BadRequestException,
} from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { JwtPayload } from '../auth/strategies/jwt.strategy';

interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  @Get('stats')
  async getStats(@Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.dashboardService.getStats(organizationId);
  }

  @Get('financial-stats')
  async getFinancialStats(
    @Request() req: AuthenticatedRequest,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const organizationId = this.getOrganizationId(req);

    let fromDate: Date | undefined;
    let toDate: Date | undefined;

    if (from) {
      fromDate = new Date(from);
      if (isNaN(fromDate.getTime())) {
        throw new BadRequestException('Invalid from date');
      }
      fromDate.setHours(0, 0, 0, 0);
    }

    if (to) {
      toDate = new Date(to);
      if (isNaN(toDate.getTime())) {
        throw new BadRequestException('Invalid to date');
      }
      toDate.setHours(23, 59, 59, 999);
    }

    return this.dashboardService.getFinancialStats(organizationId, fromDate, toDate);
  }

  @Get('profit-stats')
  async getProfitStats(
    @Request() req: AuthenticatedRequest,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const organizationId = this.getOrganizationId(req);

    let fromDate: Date | undefined;
    let toDate: Date | undefined;

    if (from) {
      fromDate = new Date(from);
      if (isNaN(fromDate.getTime())) {
        throw new BadRequestException('Invalid from date');
      }
      fromDate.setHours(0, 0, 0, 0);
    }

    if (to) {
      toDate = new Date(to);
      if (isNaN(toDate.getTime())) {
        throw new BadRequestException('Invalid to date');
      }
      toDate.setHours(23, 59, 59, 999);
    }

    return this.dashboardService.getProfitStats(organizationId, fromDate, toDate);
  }

  @Get('work-order-stats')
  async getWorkOrderStats(
    @Request() req: AuthenticatedRequest,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const organizationId = this.getOrganizationId(req);

    let fromDate: Date | undefined;
    let toDate: Date | undefined;

    if (from) {
      fromDate = new Date(from);
      if (isNaN(fromDate.getTime())) {
        throw new BadRequestException('Invalid from date');
      }
      fromDate.setHours(0, 0, 0, 0);
    }

    if (to) {
      toDate = new Date(to);
      if (isNaN(toDate.getTime())) {
        throw new BadRequestException('Invalid to date');
      }
      toDate.setHours(23, 59, 59, 999);
    }

    return this.dashboardService.getWorkOrderStats(organizationId, fromDate, toDate);
  }

  @Get('technician-stats')
  async getTechnicianStats(
    @Request() req: AuthenticatedRequest,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const organizationId = this.getOrganizationId(req);

    let fromDate: Date | undefined;
    let toDate: Date | undefined;

    if (from) {
      fromDate = new Date(from);
      if (isNaN(fromDate.getTime())) {
        throw new BadRequestException('Invalid from date');
      }
      fromDate.setHours(0, 0, 0, 0);
    }

    if (to) {
      toDate = new Date(to);
      if (isNaN(toDate.getTime())) {
        throw new BadRequestException('Invalid to date');
      }
      toDate.setHours(23, 59, 59, 999);
    }

    return this.dashboardService.getTechnicianStats(organizationId, fromDate, toDate);
  }
}

