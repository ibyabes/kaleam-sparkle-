import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoyaltyService } from './loyalty.service';
import { LoyaltyController } from './loyalty.controller';
import { LoyaltyProgram } from './entities/loyalty-program.entity';
import { LoyaltyCard } from './entities/loyalty-card.entity';
import { LoyaltyTransaction } from './entities/loyalty-transaction.entity';
import { Customer } from '../customers/entities/customer.entity';
import { Vehicle } from '../customers/entities/vehicle.entity';
import { Service } from '../services/entities/service.entity';
import { ServiceGroup } from '../services/entities/service-group.entity';
import { WorkOrder } from '../work-orders/entities/work-order.entity';
import { WorkOrderItem } from '../work-orders/entities/work-order-item.entity';
import { Invoice } from '../invoices/entities/invoice.entity';
import { InvoiceItem } from '../invoices/entities/invoice-item.entity';
import { WorkOrdersModule } from '../work-orders/work-orders.module';
import { InvoicesModule } from '../invoices/invoices.module';
import { AccountsModule } from '../accounts/accounts.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      LoyaltyProgram,
      LoyaltyCard,
      LoyaltyTransaction,
      Customer,
      Vehicle,
      Service,
      ServiceGroup,
      WorkOrder,
      WorkOrderItem,
      Invoice,
      InvoiceItem,
    ]),
    forwardRef(() => WorkOrdersModule),
    forwardRef(() => InvoicesModule),
    forwardRef(() => AccountsModule),
  ],
  controllers: [LoyaltyController],
  providers: [LoyaltyService],
  exports: [LoyaltyService],
})
export class LoyaltyModule {}

