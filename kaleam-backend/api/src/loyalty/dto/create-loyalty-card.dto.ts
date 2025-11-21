import { IsUUID, IsOptional, IsString, IsDateString } from 'class-validator';

export class CreateLoyaltyCardDto {
  @IsUUID()
  programId: string;

  @IsUUID()
  customerId: string;

  @IsUUID()
  @IsOptional()
  vehicleId?: string;

  @IsDateString()
  @IsOptional()
  expiresAt?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

