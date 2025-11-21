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
import { InventoryCategoriesService } from '../services/inventory-categories.service';
import { CreateInventoryCategoryDto } from '../dto/create-inventory-category.dto';
import { UpdateInventoryCategoryDto } from '../dto/update-inventory-category.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../../auth/strategies/jwt.strategy';

interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

@Controller('inventory-categories')
@UseGuards(JwtAuthGuard)
export class InventoryCategoriesController {
  constructor(private readonly categoriesService: InventoryCategoriesService) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createCategoryDto: CreateInventoryCategoryDto, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.categoriesService.create(createCategoryDto, organizationId);
  }

  @Get()
  findAll(@Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.categoriesService.findAll(organizationId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.categoriesService.findOne(id, organizationId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateInventoryCategoryDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.categoriesService.update(id, updateCategoryDto, organizationId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.categoriesService.remove(id, organizationId);
  }
}

