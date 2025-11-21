import { IsString, IsUUID, IsOptional } from 'class-validator';

export class UpdateWorkOrderDto {
  @IsUUID()
  @IsOptional()
  technicianId?: string | null;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  photoUrl?: string | null;
}

