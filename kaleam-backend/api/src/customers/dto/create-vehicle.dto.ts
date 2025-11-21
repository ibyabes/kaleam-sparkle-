import { IsString, IsNumber, IsOptional, MinLength, Min, Max, IsEnum } from 'class-validator';
import { VehicleType } from '../entities/vehicle.entity';

export class CreateVehicleDto {
  @IsString()
  @MinLength(1)
  make: string;

  @IsString()
  @MinLength(1)
  model: string;

  @IsNumber()
  @Min(1900)
  @Max(2100)
  @IsOptional()
  year?: number;

  @IsString()
  @IsOptional()
  plateNumber?: string;

  @IsString()
  @IsOptional()
  vin?: string;

  @IsString()
  @IsOptional()
  color?: string;

  @IsString()
  @IsOptional()
  photoUrl?: string;

  @IsEnum(VehicleType)
  @IsOptional()
  vehicleType?: VehicleType | null;

  @IsString()
  @IsOptional()
  notes?: string;
}

