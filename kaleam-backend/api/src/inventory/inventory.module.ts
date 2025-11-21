import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Warehouse } from './entities/warehouse.entity';
import { InventoryCategory } from './entities/inventory-category.entity';
import { UnitOfMeasure } from './entities/unit-of-measure.entity';
import { InventoryItem } from './entities/inventory-item.entity';
import { WarehouseStock } from './entities/warehouse-stock.entity';
import { StockMovement } from './entities/stock-movement.entity';
import { StockMovementItem } from './entities/stock-movement-item.entity';
import { StockCount } from './entities/stock-count.entity';
import { StockCountItem } from './entities/stock-count-item.entity';
import { Organization } from '../organizations/entities/organization.entity';
import { User } from '../auth/entities/user.entity';
import { WorkOrder } from '../work-orders/entities/work-order.entity';

// Services
import { WarehousesService } from './services/warehouses.service';
import { InventoryCategoriesService } from './services/inventory-categories.service';
import { UnitsOfMeasureService } from './services/units-of-measure.service';
import { InventoryItemsService } from './services/inventory-items.service';
import { StockMovementsService } from './services/stock-movements.service';
import { StockCountsService } from './services/stock-counts.service';

// Controllers
import { WarehousesController } from './controllers/warehouses.controller';
import { InventoryCategoriesController } from './controllers/inventory-categories.controller';
import { UnitsOfMeasureController } from './controllers/units-of-measure.controller';
import { InventoryItemsController } from './controllers/inventory-items.controller';
import { StockMovementsController } from './controllers/stock-movements.controller';
import { StockCountsController } from './controllers/stock-counts.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Warehouse,
      InventoryCategory,
      UnitOfMeasure,
      InventoryItem,
      WarehouseStock,
      StockMovement,
      StockMovementItem,
      StockCount,
      StockCountItem,
      Organization,
      User,
      WorkOrder,
    ]),
  ],
  controllers: [
    WarehousesController,
    InventoryCategoriesController,
    UnitsOfMeasureController,
    InventoryItemsController,
    StockMovementsController,
    StockCountsController,
  ],
  providers: [
    WarehousesService,
    InventoryCategoriesService,
    UnitsOfMeasureService,
    InventoryItemsService,
    StockMovementsService,
    StockCountsService,
  ],
  exports: [
    WarehousesService,
    InventoryCategoriesService,
    UnitsOfMeasureService,
    InventoryItemsService,
    StockMovementsService,
    StockCountsService,
  ],
})
export class InventoryModule {}

