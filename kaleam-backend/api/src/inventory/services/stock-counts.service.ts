import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { StockCount, StockCountStatus } from '../entities/stock-count.entity';
import { StockCountItem } from '../entities/stock-count-item.entity';
import { Warehouse } from '../entities/warehouse.entity';
import { InventoryItem } from '../entities/inventory-item.entity';
import { WarehouseStock } from '../entities/warehouse-stock.entity';
import { StockMovement, StockMovementType, StockMovementStatus } from '../entities/stock-movement.entity';
import { StockMovementItem } from '../entities/stock-movement-item.entity';
import { CreateStockCountDto } from '../dto/create-stock-count.dto';
import { UpdateStockCountDto } from '../dto/update-stock-count.dto';

@Injectable()
export class StockCountsService {
  constructor(
    @InjectRepository(StockCount)
    private countRepository: Repository<StockCount>,
    @InjectRepository(StockCountItem)
    private countItemRepository: Repository<StockCountItem>,
    @InjectRepository(Warehouse)
    private warehouseRepository: Repository<Warehouse>,
    @InjectRepository(InventoryItem)
    private itemRepository: Repository<InventoryItem>,
    @InjectRepository(WarehouseStock)
    private stockRepository: Repository<WarehouseStock>,
    @InjectRepository(StockMovement)
    private movementRepository: Repository<StockMovement>,
    @InjectRepository(StockMovementItem)
    private movementItemRepository: Repository<StockMovementItem>,
    private dataSource: DataSource,
  ) {}

  private async generateCountNumber(organizationId: string): Promise<string> {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const datePrefix = `${year}${month}${day}`;
    const prefix = `CNT-${datePrefix}-`;

    const allCounts = await this.countRepository.find({
      where: { organizationId },
      select: ['countNumber'],
    });

    let maxIncrement = 0;
    allCounts.forEach((count) => {
      if (count.countNumber.startsWith(prefix)) {
        const suffix = count.countNumber.replace(prefix, '');
        const increment = parseInt(suffix, 10);
        if (!isNaN(increment) && increment > maxIncrement) {
          maxIncrement = increment;
        }
      }
    });

    const nextIncrement = String(maxIncrement + 1).padStart(4, '0');
    return `${prefix}${nextIncrement}`;
  }

  async create(
    createCountDto: CreateStockCountDto,
    organizationId: string,
    userId: string,
  ): Promise<StockCount> {
    // Validate warehouse
    const warehouse = await this.warehouseRepository.findOne({
      where: { id: createCountDto.warehouseId, organizationId },
    });
    if (!warehouse) {
      throw new NotFoundException(
        `Warehouse with ID "${createCountDto.warehouseId}" not found`,
      );
    }

    // Get current stock for items
    const itemIds = createCountDto.items.map((item) => item.itemId);
    const items = await this.itemRepository.find({
      where: itemIds.map((id) => ({ id, organizationId })),
    });

    if (items.length !== itemIds.length) {
      throw new NotFoundException('One or more items not found');
    }

    const countNumber = await this.generateCountNumber(organizationId);

    const count = this.countRepository.create({
      ...createCountDto,
      countNumber,
      organizationId,
      createdById: userId,
      countDate: new Date(createCountDto.countDate),
      status: StockCountStatus.DRAFT,
    });

    const savedCount = await this.countRepository.save(count);

    // Create count items with system quantities
    const countItems = await Promise.all(
      createCountDto.items.map(async (itemDto) => {
        const stock = await this.stockRepository.findOne({
          where: { warehouseId: createCountDto.warehouseId, itemId: itemDto.itemId },
        });

        const systemQuantity = stock?.quantityOnHand || 0;
        const variance = Number(itemDto.countedQuantity) - Number(systemQuantity);

        return this.countItemRepository.create({
          stockCountId: savedCount.id,
          itemId: itemDto.itemId,
          systemQuantity,
          countedQuantity: itemDto.countedQuantity,
          variance,
          notes: itemDto.notes,
        });
      }),
    );

    await this.countItemRepository.save(countItems);

    return this.findOne(savedCount.id, organizationId);
  }

  async findAll(organizationId: string): Promise<StockCount[]> {
    return this.countRepository.find({
      where: { organizationId },
      relations: ['warehouse', 'createdBy', 'approvedBy', 'items', 'items.item'],
      order: { countDate: 'DESC', createdAt: 'DESC' },
    });
  }

  async findOne(id: string, organizationId: string): Promise<StockCount> {
    const count = await this.countRepository.findOne({
      where: { id, organizationId },
      relations: [
        'warehouse',
        'createdBy',
        'approvedBy',
        'items',
        'items.item',
        'items.item.unitOfMeasure',
      ],
    });

    if (!count) {
      throw new NotFoundException(`Stock count with ID "${id}" not found`);
    }

    return count;
  }

  async update(
    id: string,
    updateCountDto: UpdateStockCountDto,
    organizationId: string,
  ): Promise<StockCount> {
    const count = await this.findOne(id, organizationId);

    if (count.status === StockCountStatus.COMPLETED) {
      throw new BadRequestException('Cannot update a completed count');
    }

    if (count.status === StockCountStatus.CANCELLED) {
      throw new BadRequestException('Cannot update a cancelled count');
    }

    Object.assign(count, updateCountDto);
    return this.countRepository.save(count);
  }

  async complete(id: string, organizationId: string, userId: string): Promise<StockCount> {
    const count = await this.findOne(id, organizationId);

    if (count.status === StockCountStatus.COMPLETED) {
      throw new BadRequestException('Count is already completed');
    }

    if (count.status === StockCountStatus.CANCELLED) {
      throw new BadRequestException('Cannot complete a cancelled count');
    }

    // Use transaction to ensure data consistency
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Create adjustment movements for variances
      const adjustmentMovements: Array<{
        itemId: string;
        quantity: number;
        variance: number;
      }> = [];

      for (const countItem of count.items) {
        if (countItem.variance !== 0) {
          adjustmentMovements.push({
            itemId: countItem.itemId,
            quantity: countItem.countedQuantity,
            variance: countItem.variance,
          });
        }
      }

      if (adjustmentMovements.length > 0) {
        // Generate movement number
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        const datePrefix = `${year}${month}${day}`;
        const prefix = `MOV-${datePrefix}-`;

        const allMovements = await queryRunner.manager.find(StockMovement, {
          where: { organizationId },
          select: ['movementNumber'],
        });

        let maxIncrement = 0;
        allMovements.forEach((movement) => {
          if (movement.movementNumber.startsWith(prefix)) {
            const suffix = movement.movementNumber.replace(prefix, '');
            const increment = parseInt(suffix, 10);
            if (!isNaN(increment) && increment > maxIncrement) {
              maxIncrement = increment;
            }
          }
        });

        const nextIncrement = String(maxIncrement + 1).padStart(4, '0');
        const movementNumber = `${prefix}${nextIncrement}`;

        // Create adjustment movement
        const adjustmentMovement = queryRunner.manager.create(StockMovement, {
          organizationId,
          movementNumber,
          type: StockMovementType.ADJUSTMENT,
          status: StockMovementStatus.POSTED,
          warehouseId: count.warehouseId,
          movementDate: new Date(),
          reference: `Stock Count: ${count.countNumber}`,
          notes: `Auto-generated from stock count ${count.countNumber}`,
          createdById: userId,
          approvedById: userId,
          approvedAt: new Date(),
        });

        const savedMovement = await queryRunner.manager.save(adjustmentMovement);

        // Create movement items
        const movementItems = await Promise.all(
          adjustmentMovements.map(async (adj) => {
            const item = await queryRunner.manager.findOne(InventoryItem, {
              where: { id: adj.itemId },
            });

            const stock = await queryRunner.manager.findOne(WarehouseStock, {
              where: { warehouseId: count.warehouseId, itemId: adj.itemId },
            });

            const unitCost = stock?.averageCost || item?.costPrice || 0;

            return queryRunner.manager.create(StockMovementItem, {
              movementId: savedMovement.id,
              itemId: adj.itemId,
              quantity: adj.quantity,
              unitCost,
              totalCost: adj.quantity * unitCost,
            });
          }),
        );

        await queryRunner.manager.save(movementItems);

        // Update stock
        for (const adj of adjustmentMovements) {
          let stock = await queryRunner.manager.findOne(WarehouseStock, {
            where: { warehouseId: count.warehouseId, itemId: adj.itemId },
          });

          if (!stock) {
            const item = await queryRunner.manager.findOne(InventoryItem, {
              where: { id: adj.itemId },
            });

            stock = queryRunner.manager.create(WarehouseStock, {
              warehouseId: count.warehouseId,
              itemId: adj.itemId,
              quantityOnHand: 0,
              quantityReserved: 0,
              quantityAvailable: 0,
              averageCost: item?.costPrice || 0,
            });
          }

          stock.quantityOnHand = adj.quantity;
          stock.quantityAvailable =
            Number(stock.quantityOnHand) - Number(stock.quantityReserved);
          stock.lastMovementDate = new Date();

          await queryRunner.manager.save(stock);
        }
      }

      // Update count status
      count.status = StockCountStatus.COMPLETED;
      count.approvedById = userId;
      count.approvedAt = new Date();

      await queryRunner.manager.save(count);

      await queryRunner.commitTransaction();

      return this.findOne(id, organizationId);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async cancel(id: string, organizationId: string): Promise<StockCount> {
    const count = await this.findOne(id, organizationId);

    if (count.status === StockCountStatus.COMPLETED) {
      throw new BadRequestException('Cannot cancel a completed count');
    }

    if (count.status === StockCountStatus.CANCELLED) {
      throw new BadRequestException('Count is already cancelled');
    }

    count.status = StockCountStatus.CANCELLED;
    return this.countRepository.save(count);
  }

  async remove(id: string, organizationId: string): Promise<void> {
    const count = await this.findOne(id, organizationId);

    if (count.status === StockCountStatus.COMPLETED) {
      throw new BadRequestException('Cannot delete a completed count');
    }

    await this.countRepository.remove(count);
  }
}

