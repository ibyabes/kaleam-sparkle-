import {
  IsString,
  IsUUID,
  IsOptional,
  IsNumber,
  IsBoolean,
  MinLength,
  Min,
} from 'class-validator';

export class CreateInventoryItemDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsString()
  @IsOptional()
  nameAr?: string | null;

  @IsString()
  @IsOptional()
  description?: string | null;

  @IsUUID()
  @IsOptional()
  categoryId?: string | null;

  @IsUUID()
  unitOfMeasureId: string;

  @IsString()
  @IsOptional()
  barcode?: string | null;

  @IsString()
  @IsOptional()
  sku?: string | null;

  @IsNumber()
  @Min(0)
  @IsOptional()
  costPrice?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  sellingPrice?: number | null;

  @IsNumber()
  @Min(0)
  @IsOptional()
  reorderPoint?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  reorderQuantity?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  minStockLevel?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  maxStockLevel?: number | null;

  @IsBoolean()
  @IsOptional()
  trackQuantity?: boolean;

  @IsBoolean()
  @IsOptional()
  isService?: boolean;

  @IsString()
  @IsOptional()
  imageUrl?: string | null;
}

