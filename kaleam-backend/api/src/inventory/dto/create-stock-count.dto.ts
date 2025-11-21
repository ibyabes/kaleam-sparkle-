import {
  IsString,
  IsUUID,
  IsOptional,
  IsDateString,
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateStockCountItemDto {
  @IsUUID()
  itemId: string;

  @IsNumber()
  @Min(0)
  countedQuantity: number;

  @IsString()
  @IsOptional()
  notes?: string | null;
}

export class CreateStockCountDto {
  @IsUUID()
  warehouseId: string;

  @IsDateString()
  countDate: string;

  @IsString()
  @IsOptional()
  notes?: string | null;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateStockCountItemDto)
  items: CreateStockCountItemDto[];
}

