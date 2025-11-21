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
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { StockCountsService } from '../services/stock-counts.service';
import { CreateStockCountDto } from '../dto/create-stock-count.dto';
import { UpdateStockCountDto } from '../dto/update-stock-count.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../../auth/strategies/jwt.strategy';

interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

@Controller('stock-counts')
@UseGuards(JwtAuthGuard)
export class StockCountsController {
  constructor(private readonly countsService: StockCountsService) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  private getUserId(req: AuthenticatedRequest): string {
    return req.user.userId;
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createCountDto: CreateStockCountDto, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    const userId = this.getUserId(req);
    return this.countsService.create(createCountDto, organizationId, userId);
  }

  @Get()
  findAll(@Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.countsService.findAll(organizationId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.countsService.findOne(id, organizationId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCountDto: UpdateStockCountDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.countsService.update(id, updateCountDto, organizationId);
  }

  @Post(':id/complete')
  @HttpCode(HttpStatus.OK)
  complete(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    const userId = this.getUserId(req);
    return this.countsService.complete(id, organizationId, userId);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.countsService.cancel(id, organizationId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.countsService.remove(id, organizationId);
  }
}

