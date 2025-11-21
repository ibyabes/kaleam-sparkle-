import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { Organization } from './organization.entity';

export enum FeatureKey {
  ACCOUNTING_SYSTEM = 'accounting_system',
  ADVANCED_REPORTS = 'advanced_reports',
  EMPLOYEE_MANAGEMENT = 'employee_management',
  CUSTOMER_MANAGEMENT = 'customer_management',
  INVENTORY_MANAGEMENT = 'inventory_management',
  MULTI_BRANCH = 'multi_branch',
}

@Entity('organization_features')
@Unique(['organizationId', 'featureKey'])
export class OrganizationFeature {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'organization_id', type: 'uuid' })
  organizationId: string;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @Column({
    name: 'feature_key',
    type: 'enum',
    enum: FeatureKey,
  })
  featureKey: FeatureKey;

  @Column({ name: 'is_enabled', default: true })
  isEnabled: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

