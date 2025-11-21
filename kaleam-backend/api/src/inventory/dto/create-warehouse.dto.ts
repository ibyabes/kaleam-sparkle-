import { IsString, IsUUID, IsOptional, IsBoolean, MinLength } from 'class-validator';

export class CreateWarehouseDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsString()
  @IsOptional()
  nameAr?: string | null;

  @IsString()
  @IsOptional()
  description?: string | null;

  @IsString()
  @IsOptional()
  address?: string | null;

  @IsString()
  @IsOptional()
  phone?: string | null;

  @IsString()
  @IsOptional()
  email?: string | null;

  @IsUUID()
  @IsOptional()
  managerId?: string | null;

  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;
}

