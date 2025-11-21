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
import { ServiceGroup } from '../../services/entities/service-group.entity';
import { Service } from '../../services/entities/service.entity';
import { LoyaltyCard } from './loyalty-card.entity';

export enum ProgramType {
  PUNCH_CARD = 'punch_card',
  PREPAID_PACKAGE = 'prepaid_package',
}

export enum VehicleType {
  SEDAN = 'sedan',
  SUV = 'suv',
  TRUCK = 'truck',
  MOTORCYCLE = 'motorcycle',
  ANY = 'any',
}

@Entity('loyalty_programs')
export class LoyaltyProgram {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'organization_id', type: 'uuid' })
  organizationId: string;

  @ManyToOne(() => Organization, { nullable: false })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @Column()
  name: string;

  @Column({ name: 'name_ar', type: 'text', nullable: true })
  nameAr: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'description_ar', type: 'text', nullable: true })
  descriptionAr: string | null;

  @Column({
    name: 'program_type',
    type: 'enum',
    enum: ProgramType,
  })
  programType: ProgramType;

  @Column({ name: 'required_visits', type: 'integer', nullable: true })
  requiredVisits: number | null;

  @Column({ name: 'free_visits', type: 'integer', nullable: true, default: 1 })
  freeVisits: number | null;

  @Column({ name: 'total_credits', type: 'integer', nullable: true })
  totalCredits: number | null;

  @Column({ name: 'package_price', type: 'decimal', precision: 10, scale: 2, nullable: true })
  packagePrice: number | null;

  @Column({ name: 'applicable_service_group_id', type: 'uuid', nullable: true })
  applicableServiceGroupId: string | null;

  @ManyToOne(() => ServiceGroup, { nullable: true })
  @JoinColumn({ name: 'applicable_service_group_id' })
  applicableServiceGroup: ServiceGroup | null;

  @Column({ name: 'applicable_service_id', type: 'uuid', nullable: true })
  applicableServiceId: string | null;

  @ManyToOne(() => Service, { nullable: true })
  @JoinColumn({ name: 'applicable_service_id' })
  applicableService: Service | null;

  @Column({
    name: 'applicable_vehicle_type',
    type: 'enum',
    enum: VehicleType,
    default: VehicleType.ANY,
  })
  applicableVehicleType: VehicleType;

  @Column({ name: 'max_cards_per_customer', type: 'integer', nullable: true })
  maxCardsPerCustomer: number | null;

  @Column({ name: 'valid_from', type: 'timestamp', nullable: true })
  validFrom: Date | null;

  @Column({ name: 'valid_to', type: 'timestamp', nullable: true })
  validTo: Date | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @OneToMany(() => LoyaltyCard, (card) => card.program)
  cards: LoyaltyCard[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

