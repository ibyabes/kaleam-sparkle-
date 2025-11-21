import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateLoyaltyProgramDto } from './create-loyalty-program.dto';

export class UpdateLoyaltyProgramDto extends PartialType(CreateLoyaltyProgramDto) {
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

