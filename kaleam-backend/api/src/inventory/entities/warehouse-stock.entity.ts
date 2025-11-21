import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Warehouse } from './warehouse.entity';
import { InventoryItem } from './inventory-item.entity';

@Entity('warehouse_stock')
@Index(['warehouseId', 'itemId'], { unique: true })
export class WarehouseStock {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'warehouse_id', type: 'uuid' })
  warehouseId: string;

  @ManyToOne(() => Warehouse)
  @JoinColumn({ name: 'warehouse_id' })
  warehouse: Warehouse;

  @Column({ name: 'item_id', type: 'uuid' })
  itemId: string;

  @ManyToOne(() => InventoryItem)
  @JoinColumn({ name: 'item_id' })
  item: InventoryItem;

  @Column({ name: 'quantity_on_hand', type: 'numeric', precision: 10, scale: 2, default: 0 })
  quantityOnHand: number;

  @Column({ name: 'quantity_reserved', type: 'numeric', precision: 10, scale: 2, default: 0 })
  quantityReserved: number;

  @Column({ name: 'quantity_available', type: 'numeric', precision: 10, scale: 2, default: 0 })
  quantityAvailable: number;

  @Column({ name: 'average_cost', type: 'numeric', precision: 10, scale: 2, default: 0 })
  averageCost: number;

  @Column({ name: 'last_movement_date', type: 'timestamp', nullable: true })
  lastMovementDate: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

