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
import { LoyaltyProgram } from './loyalty-program.entity';
import { Customer } from '../../customers/entities/customer.entity';
import { Vehicle } from '../../customers/entities/vehicle.entity';
import { LoyaltyTransaction } from './loyalty-transaction.entity';

export enum LoyaltyCardStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  EXPIRED = 'expired',
  CANCELLED = 'cancelled',
}

@Entity('loyalty_cards')
export class LoyaltyCard {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'organization_id', type: 'uuid' })
  organizationId: string;

  @ManyToOne(() => Organization, { nullable: false })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @Column({ name: 'program_id', type: 'uuid' })
  programId: string;

  @ManyToOne(() => LoyaltyProgram, (program) => program.cards, { nullable: false })
  @JoinColumn({ name: 'program_id' })
  program: LoyaltyProgram;

  @Column({ name: 'customer_id', type: 'uuid' })
  customerId: string;

  @ManyToOne(() => Customer, { nullable: false })
  @JoinColumn({ name: 'customer_id' })
  customer: Customer;

  @Column({ name: 'vehicle_id', type: 'uuid', nullable: true })
  vehicleId: string | null;

  @ManyToOne(() => Vehicle, { nullable: true })
  @JoinColumn({ name: 'vehicle_id' })
  vehicle: Vehicle | null;

  @Column({ name: 'current_visits', type: 'integer', default: 0 })
  currentVisits: number;

  @Column({ name: 'remaining_credits', type: 'integer', nullable: true })
  remainingCredits: number | null;

  @Column({ name: 'total_used', type: 'integer', default: 0 })
  totalUsed: number;

  @Column({
    type: 'enum',
    enum: LoyaltyCardStatus,
    default: LoyaltyCardStatus.ACTIVE,
  })
  status: LoyaltyCardStatus;

  @Column({ name: 'started_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  startedAt: Date;

  @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
  expiresAt: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => LoyaltyTransaction, (transaction) => transaction.loyaltyCard)
  transactions: LoyaltyTransaction[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

