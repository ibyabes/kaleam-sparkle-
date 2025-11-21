import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Organization } from '../../organizations/entities/organization.entity';
import { ServiceGroup } from './service-group.entity';

@Entity('services')
export class Service {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ name: 'name_ar', type: 'varchar', nullable: true })
  nameAr: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'description_ar', type: 'text', nullable: true })
  descriptionAr: string | null;

  @Column({ name: 'group_id', type: 'uuid' })
  groupId: string;

  @ManyToOne(() => ServiceGroup, (group) => group.services)
  @JoinColumn({ name: 'group_id' })
  group: ServiceGroup;

  @Column({ name: 'organization_id', type: 'uuid' })
  organizationId: string;

  @ManyToOne(() => Organization)
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @Column({ name: 'base_price', type: 'numeric', precision: 10, scale: 2 })
  basePrice: number;

  @Column({ name: 'suv_price', type: 'numeric', precision: 10, scale: 2, nullable: true })
  suvPrice: number | null;

  @Column({ name: 'truck_price', type: 'numeric', precision: 10, scale: 2, nullable: true })
  truckPrice: number | null;

  @Column({ name: 'motorcycle_price', type: 'numeric', precision: 10, scale: 2, nullable: true })
  motorcyclePrice: number | null;

  @Column({ name: 'estimated_minutes', type: 'integer', nullable: true })
  estimatedMinutes: number | null;

  @Column({ name: 'tax_percent', type: 'numeric', precision: 5, scale: 2, default: 0 })
  taxPercent: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

