import { IsUUID, IsEnum } from 'class-validator';

export enum VehicleType {
  SEDAN = 'sedan',
  SUV = 'suv',
  TRUCK = 'truck',
  MOTORCYCLE = 'motorcycle',
}

export class AddServiceDto {
  @IsUUID()
  serviceId: string;

  @IsEnum(VehicleType)
  vehicleType: VehicleType;
}

