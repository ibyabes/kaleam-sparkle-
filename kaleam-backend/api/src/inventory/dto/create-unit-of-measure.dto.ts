import { IsString, IsOptional, MinLength } from 'class-validator';

export class CreateUnitOfMeasureDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsString()
  @IsOptional()
  nameAr?: string | null;

  @IsString()
  @IsOptional()
  abbreviation?: string | null;

  @IsString()
  @IsOptional()
  abbreviationAr?: string | null;
}

