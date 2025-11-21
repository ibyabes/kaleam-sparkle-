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
import { InventoryCategory } from './inventory-category.entity';
import { UnitOfMeasure } from './unit-of-measure.entity';
import { WarehouseStock } from './warehouse-stock.entity';
import { StockMovementItem } from './stock-movement-item.entity';

@Entity('inventory_items')
export class InventoryItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'organization_id', type: 'uuid' })
  organizationId: string;

  @ManyToOne(() => Organization)
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @Column({ name: 'item_code', unique: true })
  itemCode: string;

  @Column()
  name: string;

  @Column({ name: 'name_ar', type: 'varchar', nullable: true })
  nameAr: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'category_id', type: 'uuid', nullable: true })
  categoryId: string | null;

  @ManyToOne(() => InventoryCategory, { nullable: true })
  @JoinColumn({ name: 'category_id' })
  category: InventoryCategory | null;

  @Column({ name: 'unit_of_measure_id', type: 'uuid' })
  unitOfMeasureId: string;

  @ManyToOne(() => UnitOfMeasure)
  @JoinColumn({ name: 'unit_of_measure_id' })
  unitOfMeasure: UnitOfMeasure;

  @Column({ name: 'barcode', type: 'varchar', nullable: true, unique: true })
  barcode: string | null;

  @Column({ name: 'sku', type: 'varchar', nullable: true, unique: true })
  sku: string | null;

  @Column({ name: 'cost_price', type: 'numeric', precision: 10, scale: 2, default: 0 })
  costPrice: number;

  @Column({ name: 'selling_price', type: 'numeric', precision: 10, scale: 2, nullable: true })
  sellingPrice: number | null;

  @Column({ name: 'reorder_point', type: 'numeric', precision: 10, scale: 2, default: 0 })
  reorderPoint: number;

  @Column({ name: 'reorder_quantity', type: 'numeric', precision: 10, scale: 2, default: 0 })
  reorderQuantity: number;

  @Column({ name: 'min_stock_level', type: 'numeric', precision: 10, scale: 2, default: 0 })
  minStockLevel: number;

  @Column({ name: 'max_stock_level', type: 'numeric', precision: 10, scale: 2, nullable: true })
  maxStockLevel: number | null;

  @Column({ name: 'track_quantity', default: true })
  trackQuantity: boolean;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'is_service', default: false })
  isService: boolean;

  @Column({ name: 'image_url', type: 'varchar', nullable: true })
  imageUrl: string | null;

  @OneToMany(() => WarehouseStock, (stock) => stock.item)
  warehouseStock: WarehouseStock[];

  @OneToMany(() => StockMovementItem, (item) => item.item)
  movementItems: StockMovementItem[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

