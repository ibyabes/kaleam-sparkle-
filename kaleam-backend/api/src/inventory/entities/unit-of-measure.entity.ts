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
import { InventoryItem } from './inventory-item.entity';

@Entity('units_of_measure')
export class UnitOfMeasure {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'organization_id', type: 'uuid' })
  organizationId: string;

  @ManyToOne(() => Organization)
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @Column({ name: 'unit_code', unique: true })
  unitCode: string;

  @Column()
  name: string;

  @Column({ name: 'name_ar', type: 'varchar', nullable: true })
  nameAr: string | null;

  @Column({ name: 'abbreviation', type: 'varchar', nullable: true })
  abbreviation: string | null;

  @Column({ name: 'abbreviation_ar', type: 'varchar', nullable: true })
  abbreviationAr: string | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @OneToMany(() => InventoryItem, (item) => item.unitOfMeasure)
  items: InventoryItem[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

