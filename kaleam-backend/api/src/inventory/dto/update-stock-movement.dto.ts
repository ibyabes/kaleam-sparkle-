import { PartialType } from '@nestjs/mapped-types';
import { CreateStockMovementDto } from './create-stock-movement.dto';
import { IsEnum, IsOptional } from 'class-validator';
import { StockMovementStatus } from '../entities/stock-movement.entity';

export class UpdateStockMovementDto extends PartialType(CreateStockMovementDto) {
  @IsEnum(StockMovementStatus)
  @IsOptional()
  status?: StockMovementStatus;

  @IsOptional()
  approvedById?: string | null;
}

