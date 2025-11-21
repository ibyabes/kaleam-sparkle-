import { IsString, IsUUID, IsOptional, IsNumber, Min, IsEnum, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

export enum InventoryItemSortBy {
  NAME = 'name',
  CODE = 'itemCode',
  CATEGORY = 'category',
  COST_PRICE = 'costPrice',
  CREATED_AT = 'createdAt',
}

export class FilterInventoryItemsDto {
  @IsString()
  @IsOptional()
  search?: string;

  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @IsUUID()
  @IsOptional()
  warehouseId?: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  minStockLevel?: number;

  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  lowStock?: boolean;

  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  isActive?: boolean;

  @IsEnum(InventoryItemSortBy)
  @IsOptional()
  sortBy?: InventoryItemSortBy;

  @IsString()
  @IsOptional()
  sortOrder?: 'ASC' | 'DESC';

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  page?: number;

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  limit?: number;
}

