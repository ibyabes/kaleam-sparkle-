import { IsEnum, IsUUID, IsString, IsOptional, IsDateString, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ReferenceType } from '../entities/journal-entry.entity';

export class CreateLedgerEntryDto {
  @IsUUID()
  accountId: string;

  @IsString()
  debit: string | number;

  @IsString()
  credit: string | number;
}

export class CreateJournalEntryDto {
  @IsEnum(ReferenceType)
  referenceType: ReferenceType;

  @IsUUID()
  @IsOptional()
  referenceId?: string | null;

  @IsString()
  @IsOptional()
  description?: string;

  @IsDateString()
  @IsOptional()
  entryDate?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateLedgerEntryDto)
  ledgerEntries: CreateLedgerEntryDto[];
}
