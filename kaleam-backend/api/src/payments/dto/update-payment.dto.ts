import { IsString, IsOptional } from 'class-validator';

export class UpdatePaymentDto {
  @IsString()
  @IsOptional()
  referenceNumber?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

