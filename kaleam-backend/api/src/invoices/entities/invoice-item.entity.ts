import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Invoice } from './invoice.entity';
import { WorkOrderItem } from '../../work-orders/entities/work-order-item.entity';
import { InventoryItem } from '../../inventory/entities/inventory-item.entity';

export enum InvoiceItemType {
  SERVICE = 'service',
  INVENTORY = 'inventory',
}

@Entity('invoice_items')
export class InvoiceItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'invoice_id', type: 'uuid' })
  invoiceId: string;

  @ManyToOne(() => Invoice, (invoice) => invoice.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'invoice_id' })
  invoice: Invoice;

  @Column({ name: 'work_order_item_id', type: 'uuid' })
  workOrderItemId: string;

  @ManyToOne(() => WorkOrderItem, { nullable: false })
  @JoinColumn({ name: 'work_order_item_id' })
  workOrderItem: WorkOrderItem;

  @Column({
    name: 'item_type',
    type: 'varchar',
    length: 20,
    default: InvoiceItemType.SERVICE,
  })
  itemType: InvoiceItemType;

  @Column({ name: 'inventory_item_id', type: 'uuid', nullable: true })
  inventoryItemId: string | null;

  @ManyToOne(() => InventoryItem, { nullable: true })
  @JoinColumn({ name: 'inventory_item_id' })
  inventoryItem: InventoryItem | null;

  @Column({ name: 'service_name' })
  serviceName: string;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  price: number;

  @Column({ name: 'tax_percent', type: 'numeric', precision: 5, scale: 2 })
  taxPercent: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 1 })
  quantity: number;

  @Column({ name: 'cost_price', type: 'numeric', precision: 10, scale: 2, default: 0 })
  costPrice: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
