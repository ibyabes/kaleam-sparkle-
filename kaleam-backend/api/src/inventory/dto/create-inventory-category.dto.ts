import { IsString, IsUUID, IsOptional, MinLength } from 'class-validator';

export class CreateInventoryCategoryDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsString()
  @IsOptional()
  nameAr?: string | null;

  @IsString()
  @IsOptional()
  description?: string | null;

  @IsUUID()
  @IsOptional()
  parentId?: string | null;
}

