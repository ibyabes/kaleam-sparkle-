import { IsUUID, IsNumber, IsString, IsOptional, IsEnum, IsDateString, IsArray, Min } from 'class-validator';
import { PaymentMethod } from '../entities/expense.entity';

export class CreateExpenseDto {
  @IsUUID()
  categoryId: string;

  @IsNumber()
  @Min(0.01, { message: 'Amount must be greater than 0' })
  amount: number;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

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

