import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Organization } from '../../organizations/entities/organization.entity';
import { LoyaltyCard } from './loyalty-card.entity';
import { LoyaltyProgram } from './loyalty-program.entity';
import { Customer } from '../../customers/entities/customer.entity';
import { Vehicle } from '../../customers/entities/vehicle.entity';
import { WorkOrder } from '../../work-orders/entities/work-order.entity';
import { Invoice } from '../../invoices/entities/invoice.entity';

export enum TransactionType {
  EARN = 'earn',
  REDEEM = 'redeem',
  REVERSAL = 'reversal',
}

@Entity('loyalty_transactions')
export class LoyaltyTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'organization_id', type: 'uuid' })
  organizationId: string;

  @ManyToOne(() => Organization, { nullable: false })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @Column({ name: 'loyalty_card_id', type: 'uuid' })
  loyaltyCardId: string;

  @ManyToOne(() => LoyaltyCard, (card) => card.transactions, { nullable: false })
  @JoinColumn({ name: 'loyalty_card_id' })
  loyaltyCard: LoyaltyCard;

  @Column({ name: 'program_id', type: 'uuid' })
  programId: string;

  @ManyToOne(() => LoyaltyProgram, { nullable: false })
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

  @Column({ name: 'work_order_id', type: 'uuid', nullable: true })
  workOrderId: string | null;

  @ManyToOne(() => WorkOrder, { nullable: true })
  @JoinColumn({ name: 'work_order_id' })
  workOrder: WorkOrder | null;

  @Column({ name: 'invoice_id', type: 'uuid', nullable: true })
  invoiceId: string | null;

  @ManyToOne(() => Invoice, { nullable: true })
  @JoinColumn({ name: 'invoice_id' })
  invoice: Invoice | null;

  @Column({
    type: 'enum',
    enum: TransactionType,
  })
  type: TransactionType;

  @Column({ type: 'integer' })
  units: number;

  @Column({ name: 'is_free_wash', default: false })
  isFreeWash: boolean;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

