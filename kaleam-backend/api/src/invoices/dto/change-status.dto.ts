import { IsEnum } from 'class-validator';
import { InvoiceStatus } from '../entities/invoice.entity';

export class ChangeStatusDto {
  @IsEnum(InvoiceStatus)
  status: InvoiceStatus;
}
