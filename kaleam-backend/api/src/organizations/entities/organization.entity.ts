import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Account } from '../../accounts/entities/account.entity';
import { Subscription } from '../../super-admin/entities/subscription.entity';

@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  code: string;

  @Column({ type: 'varchar', nullable: true })
  email: string | null;

  @Column({ type: 'varchar', nullable: true })
  phone: string | null;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @Column({ type: 'varchar', nullable: true })
  country: string | null;

  @Column({ type: 'varchar', nullable: true })
  timezone: string | null;

  @Column({ type: 'varchar', nullable: true, default: 'SAR' })
  currency: string | null;

  @Column({ name: 'logo_url', type: 'varchar', nullable: true })
  logoUrl: string | null;

  @Column({ name: 'tax_number', type: 'varchar', nullable: true })
  taxNumber: string | null;

  @Column({ name: 'tax_percentage', type: 'numeric', precision: 5, scale: 2, nullable: true })
  taxPercentage: number | null;

  @Column({ name: 'invoice_title', type: 'varchar', nullable: true })
  invoiceTitle: string | null;

  @Column({ name: 'invoice_sequence_start', type: 'integer', nullable: true })
  invoiceSequenceStart: number | null;

  @Column({ name: 'default_cash_account_id', type: 'uuid', nullable: true })
  defaultCashAccountId: string | null;

  @ManyToOne(() => Account, { nullable: true })
  @JoinColumn({ name: 'default_cash_account_id' })
  defaultCashAccount: Account | null;

  @Column({ name: 'default_card_account_id', type: 'uuid', nullable: true })
  defaultCardAccountId: string | null;

  @ManyToOne(() => Account, { nullable: true })
  @JoinColumn({ name: 'default_card_account_id' })
  defaultCardAccount: Account | null;

  @Column({ name: 'default_bank_account_id', type: 'uuid', nullable: true })
  defaultBankAccountId: string | null;

  @ManyToOne(() => Account, { nullable: true })
  @JoinColumn({ name: 'default_bank_account_id' })
  defaultBankAccount: Account | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'subscription_id', type: 'uuid', nullable: true })
  subscriptionId: string | null;

  @ManyToOne(() => Subscription, { nullable: true })
  @JoinColumn({ name: 'subscription_id' })
  subscription: Subscription | null;

  @Column({ name: 'subscription_expires_at', type: 'timestamp', nullable: true })
  subscriptionExpiresAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

