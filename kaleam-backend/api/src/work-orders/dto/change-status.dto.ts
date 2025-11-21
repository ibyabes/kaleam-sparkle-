import { IsEnum } from 'class-validator';
import { WorkOrderStatus } from '../entities/work-order.entity';

export class ChangeStatusDto {
  @IsEnum(WorkOrderStatus)
  status: WorkOrderStatus;
}

