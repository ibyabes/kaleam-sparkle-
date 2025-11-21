import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
  ForbiddenException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { InventoryItemsService } from '../services/inventory-items.service';
import { CreateInventoryItemDto } from '../dto/create-inventory-item.dto';
import { UpdateInventoryItemDto } from '../dto/update-inventory-item.dto';
import { FilterInventoryItemsDto } from '../dto/filter-inventory.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../../auth/strategies/jwt.strategy';

interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

@Controller('inventory-items')
@UseGuards(JwtAuthGuard)
export class InventoryItemsController {
  constructor(private readonly itemsService: InventoryItemsService) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createItemDto: CreateInventoryItemDto, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.itemsService.create(createItemDto, organizationId);
  }

  @Get()
  findAll(@Query() filterDto: FilterInventoryItemsDto, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.itemsService.findAll(organizationId, filterDto);
  }

  @Get('barcode/:barcode')
  findByBarcode(@Param('barcode') barcode: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.itemsService.findByBarcode(barcode, organizationId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.itemsService.findOne(id, organizationId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateItemDto: UpdateInventoryItemDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.itemsService.update(id, updateItemDto, organizationId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.itemsService.remove(id, organizationId);
  }
}

