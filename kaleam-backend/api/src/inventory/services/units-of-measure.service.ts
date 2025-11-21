import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UnitOfMeasure } from '../entities/unit-of-measure.entity';
import { CreateUnitOfMeasureDto } from '../dto/create-unit-of-measure.dto';
import { UpdateUnitOfMeasureDto } from '../dto/update-unit-of-measure.dto';

@Injectable()
export class UnitsOfMeasureService {
  constructor(
    @InjectRepository(UnitOfMeasure)
    private unitRepository: Repository<UnitOfMeasure>,
  ) {}

  private async generateUnitCode(organizationId: string): Promise<string> {
    const prefix = 'UOM-';
    // Get all units for this organization to find max increment
    const allUnits = await this.unitRepository.find({
      where: { organizationId },
      select: ['unitCode'],
    });

    let maxIncrement = 0;
    allUnits.forEach((unit) => {
      if (unit.unitCode.startsWith(prefix)) {
        // Extract number from code like "UOM-81853C77-0001"
        const parts = unit.unitCode.split('-');
        if (parts.length >= 3) {
          const increment = parseInt(parts[parts.length - 1], 10);
          if (!isNaN(increment) && increment > maxIncrement) {
            maxIncrement = increment;
          }
        }
      }
    });

    // Generate unique code by combining orgId prefix with increment
    // This ensures uniqueness across all organizations
    const orgPrefix = organizationId.substring(0, 8).replace(/-/g, '').toUpperCase();
    const nextIncrement = String(maxIncrement + 1).padStart(4, '0');
    return `${prefix}${orgPrefix}-${nextIncrement}`;
  }

  async create(
    createUnitDto: CreateUnitOfMeasureDto,
    organizationId: string,
  ): Promise<UnitOfMeasure> {
    const unitCode = await this.generateUnitCode(organizationId);

    const unit = this.unitRepository.create({
      ...createUnitDto,
      unitCode,
      organizationId,
    });

    return this.unitRepository.save(unit);
  }

  async findAll(organizationId: string): Promise<UnitOfMeasure[]> {
    return this.unitRepository.find({
      where: { organizationId, isActive: true },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string, organizationId: string): Promise<UnitOfMeasure> {
    const unit = await this.unitRepository.findOne({
      where: { id, organizationId },
      relations: ['items'],
    });

    if (!unit) {
      throw new NotFoundException(`Unit of measure with ID "${id}" not found`);
    }

    return unit;
  }

  async update(
    id: string,
    updateUnitDto: UpdateUnitOfMeasureDto,
    organizationId: string,
  ): Promise<UnitOfMeasure> {
    const unit = await this.findOne(id, organizationId);
    Object.assign(unit, updateUnitDto);
    return this.unitRepository.save(unit);
  }

  async remove(id: string, organizationId: string): Promise<void> {
    const unit = await this.findOne(id, organizationId);

    // Check if unit is used by items
    const itemCount = unit.items?.length || 0;
    if (itemCount > 0) {
      throw new BadRequestException(
        'Cannot delete unit of measure that is used by inventory items. Please reassign items first.',
      );
    }

    unit.isActive = false;
    await this.unitRepository.save(unit);
  }

  /**
   * Create default units of measure for a new organization
   * These are the 4 basic units that every organization should have
   */
  async createDefaultUnits(organizationId: string): Promise<UnitOfMeasure[]> {
    const defaultUnits = [
      {
        name: 'Piece',
        nameAr: 'قطعة',
        abbreviation: 'PCS',
        abbreviationAr: 'قطعة',
      },
      {
        name: 'Kilogram',
        nameAr: 'كيلوغرام',
        abbreviation: 'KG',
        abbreviationAr: 'كجم',
      },
      {
        name: 'Liter',
        nameAr: 'لتر',
        abbreviation: 'L',
        abbreviationAr: 'لتر',
      },
      {
        name: 'Meter',
        nameAr: 'متر',
        abbreviation: 'M',
        abbreviationAr: 'م',
      },
    ];

    const createdUnits: UnitOfMeasure[] = [];

    for (const unitData of defaultUnits) {
      // Check if unit already exists (by name for this organization)
      const existing = await this.unitRepository.findOne({
        where: {
          organizationId,
          name: unitData.name,
        },
      });

      if (!existing) {
        try {
          // Generate unique unitCode for this organization
          const unitCode = await this.generateUnitCode(organizationId);
          
          const unit = this.unitRepository.create({
            ...unitData,
            unitCode,
            organizationId,
            isActive: true,
          });
          const savedUnit = await this.unitRepository.save(unit);
          createdUnits.push(savedUnit);
        } catch (error: any) {
          // If unitCode conflict, try with timestamp suffix
          if (error.code === '23505' && error.constraint?.includes('unit_code')) {
            const timestamp = Date.now().toString().slice(-6);
            const unitCode = `UOM-${organizationId.substring(0, 8).replace(/-/g, '')}-${timestamp}`;
            
            const unit = this.unitRepository.create({
              ...unitData,
              unitCode,
              organizationId,
              isActive: true,
            });
            const savedUnit = await this.unitRepository.save(unit);
            createdUnits.push(savedUnit);
          } else {
            throw error;
          }
        }
      }
    }

    return createdUnits;
  }
}

