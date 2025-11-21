import { IsEnum, IsOptional, IsString, IsDateString } from 'class-validator';
import { LoyaltyCardStatus } from '../entities/loyalty-card.entity';

export class UpdateLoyaltyCardDto {
  @IsEnum(LoyaltyCardStatus)
  @IsOptional()
  status?: LoyaltyCardStatus;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsDateString()
  @IsOptional()
  expiresAt?: Date | string;
}

