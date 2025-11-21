import { IsString, IsNumber, IsOptional, IsEnum, IsObject } from 'class-validator';
import { SubscriptionStatus } from '../entities/subscription.entity';

export class CreateSubscriptionDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  price: number;

  @IsNumber()
  @IsOptional()
  workOrderLimit?: number;

  @IsNumber()
  @IsOptional()
  usersLimit?: number;

  @IsObject()
  @IsOptional()
  features?: Record<string, any>;

  @IsObject()
  @IsOptional()
  limitations?: Record<string, any>;

  @IsEnum(SubscriptionStatus)
  @IsOptional()
  status?: SubscriptionStatus;
}

