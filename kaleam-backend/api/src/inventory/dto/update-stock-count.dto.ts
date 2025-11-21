import { PartialType } from '@nestjs/mapped-types';
import { CreateStockCountDto } from './create-stock-count.dto';
import { IsEnum, IsOptional } from 'class-validator';
import { StockCountStatus } from '../entities/stock-count.entity';

export class UpdateStockCountDto extends PartialType(CreateStockCountDto) {
  @IsEnum(StockCountStatus)
  @IsOptional()
  status?: StockCountStatus;

  @IsOptional()
  approvedById?: string | null;
}

