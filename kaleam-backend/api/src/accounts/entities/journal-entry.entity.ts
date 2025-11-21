import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Organization } from '../../organizations/entities/organization.entity';
import { LedgerEntry } from './ledger-entry.entity';

export enum ReferenceType {
  INVOICE = 'invoice',
  PAYMENT = 'payment',
  MANUAL = 'manual',
}

@Entity('journal_entries')
export class JournalEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'organization_id', type: 'uuid' })
  organizationId: string;

  @ManyToOne(() => Organization, { nullable: false })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @Column({
    name: 'reference_type',
    type: 'enum',
    enum: ReferenceType,
  })
  referenceType: ReferenceType;

  @Column({ name: 'reference_id', type: 'uuid', nullable: true })
  referenceId: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'entry_date', type: 'date' })
  entryDate: Date;

  @OneToMany(() => LedgerEntry, (ledgerEntry) => ledgerEntry.journalEntry, {
    cascade: true,
  })
  ledgerEntries: LedgerEntry[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
