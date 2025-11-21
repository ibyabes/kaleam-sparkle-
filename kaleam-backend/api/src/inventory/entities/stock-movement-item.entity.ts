import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { StockMovement } from './stock-movement.entity';
import { InventoryItem } from './inventory-item.entity';

@Entity('stock_movement_items')
export class StockMovementItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'movement_id', type: 'uuid' })
  movementId: string;

  @ManyToOne(() => StockMovement, (movement) => movement.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'movement_id' })
  movement: StockMovement;

  @Column({ name: 'item_id', type: 'uuid' })
  itemId: string;

  @ManyToOne(() => InventoryItem)
  @JoinColumn({ name: 'item_id' })
  item: InventoryItem;

  @Column({ name: 'quantity', type: 'numeric', precision: 10, scale: 2 })
  quantity: number;

  @Column({ name: 'unit_cost', type: 'numeric', precision: 10, scale: 2, default: 0 })
  unitCost: number;

  @Column({ name: 'total_cost', type: 'numeric', precision: 10, scale: 2, default: 0 })
  totalCost: number;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

