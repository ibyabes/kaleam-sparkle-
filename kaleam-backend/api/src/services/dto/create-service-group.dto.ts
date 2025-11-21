import { IsString, IsOptional, MinLength } from 'class-validator';

export class CreateServiceGroupDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsString()
  @IsOptional()
  description?: string;
}

