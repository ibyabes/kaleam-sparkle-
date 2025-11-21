import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class CreateExpenseCategoryDto {
  @IsString()
  name: string;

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

