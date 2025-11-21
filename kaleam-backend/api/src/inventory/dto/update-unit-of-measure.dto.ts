import { PartialType } from '@nestjs/mapped-types';
import { CreateUnitOfMeasureDto } from './create-unit-of-measure.dto';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateUnitOfMeasureDto extends PartialType(CreateUnitOfMeasureDto) {
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

