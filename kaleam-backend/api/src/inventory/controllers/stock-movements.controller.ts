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
import { StockMovementsService } from '../services/stock-movements.service';
import { CreateStockMovementDto } from '../dto/create-stock-movement.dto';
import { UpdateStockMovementDto } from '../dto/update-stock-movement.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../../auth/strategies/jwt.strategy';

interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

@Controller('stock-movements')
@UseGuards(JwtAuthGuard)
export class StockMovementsController {
  constructor(private readonly movementsService: StockMovementsService) {}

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
  create(@Body() createMovementDto: CreateStockMovementDto, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    const userId = this.getUserId(req);
    return this.movementsService.create(createMovementDto, organizationId, userId);
  }

  @Get()
  findAll(@Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.movementsService.findAll(organizationId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.movementsService.findOne(id, organizationId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateMovementDto: UpdateStockMovementDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.movementsService.update(id, updateMovementDto, organizationId);
  }

  @Post(':id/post')
  @HttpCode(HttpStatus.OK)
  post(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    const userId = this.getUserId(req);
    return this.movementsService.post(id, organizationId, userId);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.movementsService.cancel(id, organizationId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.movementsService.remove(id, organizationId);
  }
}

