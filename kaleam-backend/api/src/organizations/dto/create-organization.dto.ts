import { IsString, IsEmail, IsOptional, MinLength, Matches, IsNumber, IsUUID, Min, Max } from 'class-validator';

export class CreateOrganizationDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsString()
  @MinLength(2)
  @Matches(/^[A-Z0-9-]+$/, {
    message: 'Code must contain only uppercase letters, numbers, and hyphens',
  })
  code: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsOptional()
  country?: string;

  @IsString()
  @IsOptional()
  timezone?: string;

  @IsString()
  @IsOptional()
  currency?: string | null;

  @IsString()
  @IsOptional()
  logoUrl?: string | null;

  @IsString()
  @IsOptional()
  taxNumber?: string | null;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  taxPercentage?: number | null;

  @IsString()
  @IsOptional()
  invoiceTitle?: string | null;

  @IsNumber()
  @Min(1)
  @IsOptional()
  invoiceSequenceStart?: number | null;

  @IsUUID()
  @IsOptional()
  defaultCashAccountId?: string | null;

  @IsUUID()
  @IsOptional()
  defaultCardAccountId?: string | null;

  @IsUUID()
  @IsOptional()
  defaultBankAccountId?: string | null;
}

