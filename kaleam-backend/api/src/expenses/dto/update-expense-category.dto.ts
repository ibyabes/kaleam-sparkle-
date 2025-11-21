import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class UpdateExpenseCategoryDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  accountCode?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

