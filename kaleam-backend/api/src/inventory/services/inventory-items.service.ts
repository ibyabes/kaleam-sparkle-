import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, FindOptionsWhere } from 'typeorm';
import { InventoryItem } from '../entities/inventory-item.entity';
import { UnitOfMeasure } from '../entities/unit-of-measure.entity';
import { InventoryCategory } from '../entities/inventory-category.entity';
import { WarehouseStock } from '../entities/warehouse-stock.entity';
import { CreateInventoryItemDto } from '../dto/create-inventory-item.dto';
import { UpdateInventoryItemDto } from '../dto/update-inventory-item.dto';
import { FilterInventoryItemsDto } from '../dto/filter-inventory.dto';

@Injectable()
export class InventoryItemsService {
  constructor(
    @InjectRepository(InventoryItem)
    private itemRepository: Repository<InventoryItem>,
    @InjectRepository(UnitOfMeasure)
    private unitRepository: Repository<UnitOfMeasure>,
    @InjectRepository(InventoryCategory)
    private categoryRepository: Repository<InventoryCategory>,
    @InjectRepository(WarehouseStock)
    private stockRepository: Repository<WarehouseStock>,
  ) {}

  private async generateItemCode(organizationId: string): Promise<string> {
    const prefix = 'ITEM-';
    const allItems = await this.itemRepository.find({
      where: { organizationId },
      select: ['itemCode'],
    });

    let maxIncrement = 0;
    allItems.forEach((item) => {
      if (item.itemCode.startsWith(prefix)) {
        const suffix = item.itemCode.replace(prefix, '');
        const increment = parseInt(suffix, 10);
        if (!isNaN(increment) && increment > maxIncrement) {
          maxIncrement = increment;
        }
      }
    });

    const nextIncrement = String(maxIncrement + 1).padStart(6, '0');
    return `${prefix}${nextIncrement}`;
  }

  private generateBarcode(organizationId: string, itemCode: string): string {
    // Simple barcode generation: ORG_ID + ITEM_CODE (last 8 chars)
    const orgPrefix = organizationId.substring(0, 4).replace(/-/g, '');
    const itemSuffix = itemCode.replace(/[^0-9]/g, '').slice(-8).padStart(8, '0');
    return `${orgPrefix}${itemSuffix}`;
  }

  async create(
    createItemDto: CreateInventoryItemDto,
    organizationId: string,
  ): Promise<InventoryItem> {
    // Validate unit of measure
    const unit = await this.unitRepository.findOne({
      where: { id: createItemDto.unitOfMeasureId, organizationId },
    });
    if (!unit) {
      throw new NotFoundException(
        `Unit of measure with ID "${createItemDto.unitOfMeasureId}" not found`,
      );
    }

    // Validate category if provided
    if (createItemDto.categoryId) {
      const category = await this.categoryRepository.findOne({
        where: { id: createItemDto.categoryId, organizationId },
      });
      if (!category) {
        throw new NotFoundException(
          `Category with ID "${createItemDto.categoryId}" not found`,
        );
      }
    }

    const itemCode = await this.generateItemCode(organizationId);
    const barcode = createItemDto.barcode || this.generateBarcode(organizationId, itemCode);

    // Check barcode uniqueness
    if (createItemDto.barcode) {
      const existing = await this.itemRepository.findOne({
        where: { barcode: createItemDto.barcode, organizationId },
      });
      if (existing) {
        throw new BadRequestException('Barcode already exists');
      }
    }

    const item = this.itemRepository.create({
      ...createItemDto,
      itemCode,
      barcode,
      organizationId,
      costPrice: createItemDto.costPrice || 0,
      reorderPoint: createItemDto.reorderPoint || 0,
      reorderQuantity: createItemDto.reorderQuantity || 0,
      minStockLevel: createItemDto.minStockLevel || 0,
      trackQuantity: createItemDto.trackQuantity !== false,
      isService: createItemDto.isService || false,
    });

    return this.itemRepository.save(item);
  }

  async findAll(
    organizationId: string,
    filterDto?: FilterInventoryItemsDto,
  ): Promise<{ items: InventoryItem[]; total: number }> {
    const queryBuilder = this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.category', 'category')
      .leftJoinAndSelect('item.unitOfMeasure', 'unitOfMeasure')
      .leftJoinAndSelect('item.warehouseStock', 'warehouseStock')
      .leftJoinAndSelect('warehouseStock.warehouse', 'warehouse')
      .where('item.organizationId = :organizationId', { organizationId });

    if (filterDto) {
      if (filterDto.search) {
        queryBuilder.andWhere(
          '(item.name LIKE :search OR item.nameAr LIKE :search OR item.itemCode LIKE :search OR item.barcode LIKE :search)',
          { search: `%${filterDto.search}%` },
        );
      }

      if (filterDto.categoryId) {
        queryBuilder.andWhere('item.categoryId = :categoryId', {
          categoryId: filterDto.categoryId,
        });
      }

      if (filterDto.isActive !== undefined) {
        queryBuilder.andWhere('item.isActive = :isActive', {
          isActive: filterDto.isActive,
        });
      }

      if (filterDto.sortBy) {
        const sortOrder = filterDto.sortOrder || 'ASC';
        queryBuilder.orderBy(`item.${filterDto.sortBy}`, sortOrder);
      } else {
        queryBuilder.orderBy('item.name', 'ASC');
      }

      if (filterDto.page && filterDto.limit) {
        queryBuilder.skip((filterDto.page - 1) * filterDto.limit).take(filterDto.limit);
      }
    } else {
      queryBuilder.orderBy('item.name', 'ASC');
    }

    const [items, total] = await queryBuilder.getManyAndCount();

    // Convert numeric fields from string to number (PostgreSQL returns numeric as string)
    items.forEach((item) => {
      if (typeof item.costPrice === 'string') {
        item.costPrice = parseFloat(item.costPrice) || 0;
      }
      if (item.sellingPrice && typeof item.sellingPrice === 'string') {
        item.sellingPrice = parseFloat(item.sellingPrice) || null;
      }
      if (typeof item.reorderPoint === 'string') {
        item.reorderPoint = parseFloat(item.reorderPoint) || 0;
      }
      if (typeof item.reorderQuantity === 'string') {
        item.reorderQuantity = parseFloat(item.reorderQuantity) || 0;
      }
      if (typeof item.minStockLevel === 'string') {
        item.minStockLevel = parseFloat(item.minStockLevel) || 0;
      }
      if (item.maxStockLevel && typeof item.maxStockLevel === 'string') {
        item.maxStockLevel = parseFloat(item.maxStockLevel) || null;
      }
    });

    // Filter by warehouse stock if warehouseId provided
    if (filterDto?.warehouseId) {
      const warehouseStock = await this.stockRepository.find({
        where: { warehouseId: filterDto.warehouseId },
        relations: ['item'],
      });

      const stockMap = new Map(
        warehouseStock.map((stock) => [stock.itemId, stock]),
      );

      const filteredItems = items.filter((item) => {
        const stock = stockMap.get(item.id);
        if (filterDto.lowStock && stock) {
          return stock.quantityAvailable <= item.reorderPoint;
        }
        return true;
      });

      return { items: filteredItems, total: filteredItems.length };
    }

    return { items, total };
  }

  async findOne(id: string, organizationId: string): Promise<InventoryItem> {
    const item = await this.itemRepository.findOne({
      where: { id, organizationId },
      relations: ['category', 'unitOfMeasure', 'warehouseStock', 'warehouseStock.warehouse'],
    });

    if (!item) {
      throw new NotFoundException(`Inventory item with ID "${id}" not found`);
    }

    // Convert numeric fields from string to number (PostgreSQL returns numeric as string)
    if (typeof item.costPrice === 'string') {
      item.costPrice = parseFloat(item.costPrice) || 0;
    }
    if (item.sellingPrice && typeof item.sellingPrice === 'string') {
      item.sellingPrice = parseFloat(item.sellingPrice) || null;
    }
    if (typeof item.reorderPoint === 'string') {
      item.reorderPoint = parseFloat(item.reorderPoint) || 0;
    }
    if (typeof item.reorderQuantity === 'string') {
      item.reorderQuantity = parseFloat(item.reorderQuantity) || 0;
    }
    if (typeof item.minStockLevel === 'string') {
      item.minStockLevel = parseFloat(item.minStockLevel) || 0;
    }
    if (item.maxStockLevel && typeof item.maxStockLevel === 'string') {
      item.maxStockLevel = parseFloat(item.maxStockLevel) || null;
    }

    return item;
  }

  async findByBarcode(barcode: string, organizationId: string): Promise<InventoryItem> {
    const item = await this.itemRepository.findOne({
      where: { barcode, organizationId },
      relations: ['category', 'unitOfMeasure'],
    });

    if (!item) {
      throw new NotFoundException(`Inventory item with barcode "${barcode}" not found`);
    }

    return item;
  }

  async update(
    id: string,
    updateItemDto: UpdateInventoryItemDto,
    organizationId: string,
  ): Promise<InventoryItem> {
    const item = await this.findOne(id, organizationId);

    // Validate unit of measure if changed
    if (updateItemDto.unitOfMeasureId) {
      const unit = await this.unitRepository.findOne({
        where: { id: updateItemDto.unitOfMeasureId, organizationId },
      });
      if (!unit) {
        throw new NotFoundException(
          `Unit of measure with ID "${updateItemDto.unitOfMeasureId}" not found`,
        );
      }
    }

    // Validate category if changed
    if (updateItemDto.categoryId !== undefined) {
      if (updateItemDto.categoryId) {
        const category = await this.categoryRepository.findOne({
          where: { id: updateItemDto.categoryId, organizationId },
        });
        if (!category) {
          throw new NotFoundException(
            `Category with ID "${updateItemDto.categoryId}" not found`,
          );
        }
      }
    }

    // Check barcode uniqueness if changed
    if (updateItemDto.barcode && updateItemDto.barcode !== item.barcode) {
      const existing = await this.itemRepository.findOne({
        where: { barcode: updateItemDto.barcode, organizationId },
      });
      if (existing) {
        throw new BadRequestException('Barcode already exists');
      }
    }

    Object.assign(item, updateItemDto);
    return this.itemRepository.save(item);
  }

  async remove(id: string, organizationId: string): Promise<void> {
    const item = await this.findOne(id, organizationId);

    // Check if item has stock
    const stockCount = await this.stockRepository
      .createQueryBuilder('stock')
      .where('stock.itemId = :itemId', { itemId: id })
      .andWhere('stock.quantityOnHand > 0')
      .getCount();

    if (stockCount > 0) {
      throw new BadRequestException(
        'Cannot delete item with existing stock. Please adjust stock to zero first.',
      );
    }

    item.isActive = false;
    await this.itemRepository.save(item);
  }
}

