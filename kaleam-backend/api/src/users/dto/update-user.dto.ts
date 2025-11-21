import { IsString, IsEmail, IsEnum, IsOptional, IsBoolean, IsUUID } from 'class-validator';
import { UserRole } from '../../auth/entities/user.entity';

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  fullName?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsEnum(UserRole)
  @IsOptional()
  role?: UserRole;

  @IsUUID()
  @IsOptional()
  organizationId?: string | null;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

