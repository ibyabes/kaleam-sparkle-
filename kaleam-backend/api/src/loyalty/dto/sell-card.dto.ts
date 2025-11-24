import { IsUUID, IsNumber, Min, IsOptional, IsString } from 'class-validator';

export class SellCardDto {
  @IsUUID()
  programId: string;

  @IsUUID()
  customerId: string;

  @IsUUID()
  @IsOptional()
  vehicleId?: string;

  @IsNumber()
  @Min(0)
  purchasePrice: number;

  @IsString()
  @IsOptional()
  notes?: string;
}

