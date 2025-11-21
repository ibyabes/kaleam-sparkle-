import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { StockCount } from './stock-count.entity';
import { InventoryItem } from './inventory-item.entity';

@Entity('stock_count_items')
export class StockCountItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'stock_count_id', type: 'uuid' })
  stockCountId: string;

  @ManyToOne(() => StockCount, (count) => count.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'stock_count_id' })
  stockCount: StockCount;

  @Column({ name: 'item_id', type: 'uuid' })
  itemId: string;

  @ManyToOne(() => InventoryItem)
  @JoinColumn({ name: 'item_id' })
  item: InventoryItem;

  @Column({ name: 'system_quantity', type: 'numeric', precision: 10, scale: 2 })
  systemQuantity: number;

  @Column({ name: 'counted_quantity', type: 'numeric', precision: 10, scale: 2 })
  countedQuantity: number;

  @Column({ name: 'variance', type: 'numeric', precision: 10, scale: 2, default: 0 })
  variance: number;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

