import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { StockMovement, StockMovementType, StockMovementStatus } from '../entities/stock-movement.entity';
import { StockMovementItem } from '../entities/stock-movement-item.entity';
import { Warehouse } from '../entities/warehouse.entity';
import { InventoryItem } from '../entities/inventory-item.entity';
import { WarehouseStock } from '../entities/warehouse-stock.entity';
import { CreateStockMovementDto } from '../dto/create-stock-movement.dto';
import { UpdateStockMovementDto } from '../dto/update-stock-movement.dto';

@Injectable()
export class StockMovementsService {
  constructor(
    @InjectRepository(StockMovement)
    private movementRepository: Repository<StockMovement>,
    @InjectRepository(StockMovementItem)
    private movementItemRepository: Repository<StockMovementItem>,
    @InjectRepository(Warehouse)
    private warehouseRepository: Repository<Warehouse>,
    @InjectRepository(InventoryItem)
    private itemRepository: Repository<InventoryItem>,
    @InjectRepository(WarehouseStock)
    private stockRepository: Repository<WarehouseStock>,
    private dataSource: DataSource,
  ) {}

  private async generateMovementNumber(organizationId: string): Promise<string> {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const datePrefix = `${year}${month}${day}`;
    const prefix = `MOV-${datePrefix}-`;

    const allMovements = await this.movementRepository.find({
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
    return `${prefix}${nextIncrement}`;
  }

  async create(
    createMovementDto: CreateStockMovementDto,
    organizationId: string,
    userId: string,
  ): Promise<StockMovement> {
    // Validate warehouse
    const warehouse = await this.warehouseRepository.findOne({
      where: { id: createMovementDto.warehouseId, organizationId },
    });
    if (!warehouse) {
      throw new NotFoundException(
        `Warehouse with ID "${createMovementDto.warehouseId}" not found`,
      );
    }

    // Validate toWarehouse for transfers
    if (createMovementDto.type === StockMovementType.TRANSFER) {
      if (!createMovementDto.toWarehouseId) {
        throw new BadRequestException('Transfer requires toWarehouseId');
      }
      const toWarehouse = await this.warehouseRepository.findOne({
        where: { id: createMovementDto.toWarehouseId, organizationId },
      });
      if (!toWarehouse) {
        throw new NotFoundException(
          `To warehouse with ID "${createMovementDto.toWarehouseId}" not found`,
        );
      }
      if (createMovementDto.warehouseId === createMovementDto.toWarehouseId) {
        throw new BadRequestException('Cannot transfer to the same warehouse');
      }
    }

    // Validate items
    const itemIds = createMovementDto.items.map((item) => item.itemId);
    const items = await this.itemRepository.find({
      where: itemIds.map((id) => ({ id, organizationId })),
    });

    if (items.length !== itemIds.length) {
      throw new NotFoundException('One or more items not found');
    }

    // Validate quantities for issues and transfers
    if (
      createMovementDto.type === StockMovementType.ISSUE ||
      createMovementDto.type === StockMovementType.TRANSFER
    ) {
      for (const itemDto of createMovementDto.items) {
        const stock = await this.stockRepository.findOne({
          where: { warehouseId: createMovementDto.warehouseId, itemId: itemDto.itemId },
        });
        const availableQuantity = stock?.quantityAvailable || 0;
        if (availableQuantity < itemDto.quantity) {
          throw new BadRequestException(
            `Insufficient stock for item ${itemDto.itemId}. Available: ${availableQuantity}, Requested: ${itemDto.quantity}`,
          );
        }
      }
    }

    const movementNumber = await this.generateMovementNumber(organizationId);

    const movement = this.movementRepository.create({
      ...createMovementDto,
      movementNumber,
      organizationId,
      createdById: userId,
      movementDate: new Date(createMovementDto.movementDate),
      status: StockMovementStatus.DRAFT,
    });

    const savedMovement = await this.movementRepository.save(movement);

    // Create movement items
    const movementItems = createMovementDto.items.map((itemDto) => {
      const item = items.find((i) => i.id === itemDto.itemId);
      const unitCost = itemDto.unitCost || item?.costPrice || 0;
      return this.movementItemRepository.create({
        movementId: savedMovement.id,
        itemId: itemDto.itemId,
        quantity: itemDto.quantity,
        unitCost,
        totalCost: itemDto.quantity * unitCost,
        notes: itemDto.notes,
      });
    });

    await this.movementItemRepository.save(movementItems);

    return this.findOne(savedMovement.id, organizationId);
  }

  async findAll(organizationId: string): Promise<StockMovement[]> {
    return this.movementRepository.find({
      where: { organizationId },
      relations: ['warehouse', 'toWarehouse', 'createdBy', 'approvedBy', 'workOrder', 'items', 'items.item'],
      order: { movementDate: 'DESC', createdAt: 'DESC' },
    });
  }

  async findOne(id: string, organizationId: string): Promise<StockMovement> {
    const movement = await this.movementRepository.findOne({
      where: { id, organizationId },
      relations: [
        'warehouse',
        'toWarehouse',
        'createdBy',
        'approvedBy',
        'workOrder',
        'items',
        'items.item',
        'items.item.unitOfMeasure',
      ],
    });

    if (!movement) {
      throw new NotFoundException(`Stock movement with ID "${id}" not found`);
    }

    return movement;
  }

  async update(
    id: string,
    updateMovementDto: UpdateStockMovementDto,
    organizationId: string,
  ): Promise<StockMovement> {
    const movement = await this.findOne(id, organizationId);

    if (movement.status === StockMovementStatus.POSTED) {
      throw new BadRequestException('Cannot update a posted movement');
    }

    if (movement.status === StockMovementStatus.CANCELLED) {
      throw new BadRequestException('Cannot update a cancelled movement');
    }

    Object.assign(movement, updateMovementDto);
    return this.movementRepository.save(movement);
  }

  async post(id: string, organizationId: string, userId: string): Promise<StockMovement> {
    const movement = await this.findOne(id, organizationId);

    if (movement.status === StockMovementStatus.POSTED) {
      throw new BadRequestException('Movement is already posted');
    }

    if (movement.status === StockMovementStatus.CANCELLED) {
      throw new BadRequestException('Cannot post a cancelled movement');
    }

    // Use transaction to ensure data consistency
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Update stock based on movement type
      for (const item of movement.items) {
        let stock = await queryRunner.manager.findOne(WarehouseStock, {
          where: { warehouseId: movement.warehouseId, itemId: item.itemId },
        });

        if (!stock) {
          stock = queryRunner.manager.create(WarehouseStock, {
            warehouseId: movement.warehouseId,
            itemId: item.itemId,
            quantityOnHand: 0,
            quantityReserved: 0,
            quantityAvailable: 0,
            averageCost: item.unitCost,
          });
        }

        switch (movement.type) {
          case StockMovementType.RECEIPT:
          case StockMovementType.RETURN:
            // Increase stock
            const newQuantity = Number(stock.quantityOnHand) + Number(item.quantity);
            const newTotalCost =
              Number(stock.quantityOnHand) * Number(stock.averageCost) +
              Number(item.quantity) * Number(item.unitCost);
            stock.quantityOnHand = newQuantity;
            stock.averageCost = newQuantity > 0 ? newTotalCost / newQuantity : stock.averageCost;
            break;

          case StockMovementType.ISSUE:
            // Decrease stock
            stock.quantityOnHand = Number(stock.quantityOnHand) - Number(item.quantity);
            if (stock.quantityOnHand < 0) {
              throw new BadRequestException(
                `Insufficient stock for item ${item.item.name}`,
              );
            }
            break;

          case StockMovementType.ADJUSTMENT:
            // Set stock to specific quantity
            stock.quantityOnHand = Number(item.quantity);
            break;

          case StockMovementType.TRANSFER:
            // Decrease from source warehouse
            stock.quantityOnHand = Number(stock.quantityOnHand) - Number(item.quantity);
            if (stock.quantityOnHand < 0) {
              throw new BadRequestException(
                `Insufficient stock for item ${item.item.name}`,
              );
            }

            // Increase in destination warehouse
            if (movement.toWarehouseId) {
              let toStock = await queryRunner.manager.findOne(WarehouseStock, {
                where: { warehouseId: movement.toWarehouseId, itemId: item.itemId },
              });

              if (!toStock) {
                toStock = queryRunner.manager.create(WarehouseStock, {
                  warehouseId: movement.toWarehouseId,
                  itemId: item.itemId,
                  quantityOnHand: 0,
                  quantityReserved: 0,
                  quantityAvailable: 0,
                  averageCost: item.unitCost,
                });
              }

              const toNewQuantity = Number(toStock.quantityOnHand) + Number(item.quantity);
              const toNewTotalCost =
                Number(toStock.quantityOnHand) * Number(toStock.averageCost) +
                Number(item.quantity) * Number(item.unitCost);
              toStock.quantityOnHand = toNewQuantity;
              toStock.averageCost =
                toNewQuantity > 0 ? toNewTotalCost / toNewQuantity : toStock.averageCost;
              toStock.lastMovementDate = new Date();

              await queryRunner.manager.save(toStock);
            }
            break;
        }

        stock.quantityAvailable = Number(stock.quantityOnHand) - Number(stock.quantityReserved);
        stock.lastMovementDate = new Date();

        await queryRunner.manager.save(stock);
      }

      // Update movement status
      movement.status = StockMovementStatus.POSTED;
      movement.approvedById = userId;
      movement.approvedAt = new Date();

      await queryRunner.manager.save(movement);

      await queryRunner.commitTransaction();

      return this.findOne(id, organizationId);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async cancel(id: string, organizationId: string): Promise<StockMovement> {
    const movement = await this.findOne(id, organizationId);

    if (movement.status === StockMovementStatus.POSTED) {
      throw new BadRequestException('Cannot cancel a posted movement. Create a reversal instead.');
    }

    if (movement.status === StockMovementStatus.CANCELLED) {
      throw new BadRequestException('Movement is already cancelled');
    }

    movement.status = StockMovementStatus.CANCELLED;
    return this.movementRepository.save(movement);
  }

  async remove(id: string, organizationId: string): Promise<void> {
    const movement = await this.findOne(id, organizationId);

    if (movement.status === StockMovementStatus.POSTED) {
      throw new BadRequestException('Cannot delete a posted movement');
    }

    await this.movementRepository.remove(movement);
  }
}

