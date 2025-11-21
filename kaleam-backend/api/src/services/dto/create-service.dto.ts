import { IsString, IsUUID, IsNumber, IsOptional, MinLength, Min, Max } from 'class-validator';

export class CreateServiceDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsOptional()
  @IsString()
  nameAr?: string | null;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  descriptionAr?: string | null;

  @IsUUID()
  groupId: string;

  @IsNumber()
  @Min(0)
  basePrice: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  suvPrice?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  truckPrice?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  motorcyclePrice?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  estimatedMinutes?: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  taxPercent?: number;
}

