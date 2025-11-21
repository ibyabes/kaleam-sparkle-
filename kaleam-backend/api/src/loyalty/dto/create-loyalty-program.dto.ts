import {
  IsString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsUUID,
  IsDateString,
  Min,
  MinLength,
} from 'class-validator';
import { ProgramType, VehicleType } from '../entities/loyalty-program.entity';

export class CreateLoyaltyProgramDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsString()
  @MinLength(2)
  @IsOptional()
  nameAr?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  descriptionAr?: string;

  @IsEnum(ProgramType)
  programType: ProgramType;

  @IsNumber()
  @Min(1)
  @IsOptional()
  requiredVisits?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  freeVisits?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  totalCredits?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  packagePrice?: number;

  @IsUUID()
  @IsOptional()
  applicableServiceGroupId?: string;

  @IsUUID()
  @IsOptional()
  applicableServiceId?: string;

  @IsEnum(VehicleType)
  @IsOptional()
  applicableVehicleType?: VehicleType;

  @IsNumber()
  @Min(1)
  @IsOptional()
  maxCardsPerCustomer?: number;

  @IsDateString()
  @IsOptional()
  validFrom?: string;

  @IsDateString()
  @IsOptional()
  validTo?: string;
}

