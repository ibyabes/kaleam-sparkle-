import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvoicesService } from './invoices.service';
import { InvoicesController } from './invoices.controller';
import { Invoice } from './entities/invoice.entity';
import { InvoiceItem } from './entities/invoice-item.entity';
import { WorkOrder } from '../work-orders/entities/work-order.entity';
import { WorkOrderItem } from '../work-orders/entities/work-order-item.entity';
import { PaymentsModule } from '../payments/payments.module';
import { AccountsModule } from '../accounts/accounts.module';
import { InventoryModule } from '../inventory/inventory.module';
import { WarehouseStock } from '../inventory/entities/warehouse-stock.entity';
import { StockMovement } from '../inventory/entities/stock-movement.entity';
import { StockMovementItem } from '../inventory/entities/stock-movement-item.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Invoice,
      InvoiceItem,
      WorkOrder,
      WorkOrderItem,
      WarehouseStock,
      StockMovement,
      StockMovementItem,
    ]),
    PaymentsModule,
    forwardRef(() => AccountsModule),
    InventoryModule,
  ],
  controllers: [InvoicesController],
  providers: [InvoicesService],
  exports: [InvoicesService],
})
export class InvoicesModule {}
