import { PartialType } from '@nestjs/mapped-types';
import { CreateInventoryCategoryDto } from './create-inventory-category.dto';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateInventoryCategoryDto extends PartialType(CreateInventoryCategoryDto) {
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

