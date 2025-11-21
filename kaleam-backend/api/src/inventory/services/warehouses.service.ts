import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Warehouse } from '../entities/warehouse.entity';
import { CreateWarehouseDto } from '../dto/create-warehouse.dto';
import { UpdateWarehouseDto } from '../dto/update-warehouse.dto';

@Injectable()
export class WarehousesService {
  constructor(
    @InjectRepository(Warehouse)
    private warehouseRepository: Repository<Warehouse>,
  ) {}

  private async generateWarehouseCode(organizationId: string): Promise<string> {
    const prefix = 'WH-';
    const allWarehouses = await this.warehouseRepository.find({
      where: { organizationId },
      select: ['warehouseCode'],
    });

    let maxIncrement = 0;
    allWarehouses.forEach((warehouse) => {
      if (warehouse.warehouseCode.startsWith(prefix)) {
        const suffix = warehouse.warehouseCode.replace(prefix, '');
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
    createWarehouseDto: CreateWarehouseDto,
    organizationId: string,
  ): Promise<Warehouse> {
    const warehouseCode = await this.generateWarehouseCode(organizationId);

    // If this is set as default, unset other defaults
    if (createWarehouseDto.isDefault) {
      await this.warehouseRepository.update(
        { organizationId, isDefault: true },
        { isDefault: false },
      );
    }

    const warehouse = this.warehouseRepository.create({
      ...createWarehouseDto,
      warehouseCode,
      organizationId,
    });

    return this.warehouseRepository.save(warehouse);
  }

  async findAll(organizationId: string): Promise<Warehouse[]> {
    return this.warehouseRepository.find({
      where: { organizationId },
      relations: ['manager', 'organization'],
      order: { isDefault: 'DESC', name: 'ASC' },
    });
  }

  async findOne(id: string, organizationId: string): Promise<Warehouse> {
    const warehouse = await this.warehouseRepository.findOne({
      where: { id, organizationId },
      relations: ['manager', 'organization', 'stock', 'stock.item'],
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID "${id}" not found`);
    }

    return warehouse;
  }

  async update(
    id: string,
    updateWarehouseDto: UpdateWarehouseDto,
    organizationId: string,
  ): Promise<Warehouse> {
    const warehouse = await this.findOne(id, organizationId);

    // If setting as default, unset other defaults
    if (updateWarehouseDto.isDefault === true) {
      await this.warehouseRepository
        .createQueryBuilder()
        .update(Warehouse)
        .set({ isDefault: false })
        .where('organizationId = :organizationId', { organizationId })
        .andWhere('id != :id', { id })
        .andWhere('isDefault = :isDefault', { isDefault: true })
        .execute();
    }

    Object.assign(warehouse, updateWarehouseDto);
    return this.warehouseRepository.save(warehouse);
  }

  async remove(id: string, organizationId: string): Promise<void> {
    const warehouse = await this.findOne(id, organizationId);
    
    // Check if warehouse has stock
    const stockCount = await this.warehouseRepository
      .createQueryBuilder('warehouse')
      .leftJoin('warehouse.stock', 'stock')
      .where('warehouse.id = :id', { id })
      .andWhere('stock.quantityOnHand > 0')
      .getCount();

    if (stockCount > 0) {
      throw new BadRequestException(
        'Cannot delete warehouse with existing stock. Please transfer or adjust stock first.',
      );
    }

    warehouse.isActive = false;
    await this.warehouseRepository.save(warehouse);
  }
}

