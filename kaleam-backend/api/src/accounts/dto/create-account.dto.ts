import { IsString, IsEnum, IsUUID, IsOptional, IsBoolean } from 'class-validator';
import { AccountType } from '../entities/account.entity';

export class CreateAccountDto {
  @IsString()
  code: string;

  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  nameAr?: string | null;

  @IsEnum(AccountType)
  type: AccountType;

  @IsUUID()
  @IsOptional()
  parentId?: string | null;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
