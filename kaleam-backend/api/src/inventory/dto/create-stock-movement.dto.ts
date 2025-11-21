import {
  IsString,
  IsUUID,
  IsOptional,
  IsEnum,
  IsDateString,
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { StockMovementType } from '../entities/stock-movement.entity';

export class CreateStockMovementItemDto {
  @IsUUID()
  itemId: string;

  @IsNumber()
  @Min(0.01)
  quantity: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  unitCost?: number;

  @IsString()
  @IsOptional()
  notes?: string | null;
}

export class CreateStockMovementDto {
  @IsEnum(StockMovementType)
  type: StockMovementType;

  @IsUUID()
  warehouseId: string;

  @IsUUID()
  @IsOptional()
  toWarehouseId?: string | null;

  @IsDateString()
  movementDate: string;

  @IsString()
  @IsOptional()
  reference?: string | null;

  @IsUUID()
  @IsOptional()
  workOrderId?: string | null;

  @IsString()
  @IsOptional()
  notes?: string | null;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateStockMovementItemDto)
  items: CreateStockMovementItemDto[];
}

