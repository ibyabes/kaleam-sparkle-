import { IsUUID, IsNumber, IsString, IsOptional, IsEnum, IsDateString, IsArray, Min } from 'class-validator';
import { PaymentMethod } from '../entities/expense.entity';

export class UpdateExpenseDto {
  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @IsNumber()
  @Min(0.01)
  @IsOptional()
  amount?: number;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(PaymentMethod)
  @IsOptional()
  paymentMethod?: PaymentMethod;

  @IsDateString()
  @IsOptional()
  expenseDate?: string;

  @IsString()
  @IsOptional()
  referenceNumber?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  receiptUrls?: string[];
}

