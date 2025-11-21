import { IsUUID, IsString, IsOptional } from 'class-validator';

export class CreateWorkOrderDto {
  @IsUUID()
  customerId: string;

  @IsUUID()
  vehicleId: string;

  @IsUUID()
  @IsOptional()
  technicianId?: string | null;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

