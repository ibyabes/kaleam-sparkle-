import { IsUUID, IsOptional, IsDateString } from 'class-validator';

export class AssignSubscriptionDto {
  @IsUUID()
  subscriptionId: string;

  @IsDateString()
  @IsOptional()
  expiresAt?: string;
}

