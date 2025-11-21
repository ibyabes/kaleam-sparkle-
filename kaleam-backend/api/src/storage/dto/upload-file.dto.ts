import { IsString, IsNotEmpty, IsEnum } from 'class-validator';

export enum StorageBucket {
  VEHICLE_PHOTOS = 'vehicle-photos',
  COMPANY_LOGOS = 'company-logos',
  EXPENSE_RECEIPTS = 'expense-receipts',
  WORK_ORDER_PHOTOS = 'work-order-photos',
}

export class UploadFileDto {
  @IsEnum(StorageBucket)
  @IsNotEmpty()
  bucket: StorageBucket;

  @IsString()
  @IsNotEmpty()
  path?: string;
}

