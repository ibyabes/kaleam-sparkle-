import { IsEnum } from 'class-validator';
import { LoyaltyCardStatus } from '../entities/loyalty-card.entity';

export class ChangeCardStatusDto {
  @IsEnum(LoyaltyCardStatus)
  status: LoyaltyCardStatus;
}

