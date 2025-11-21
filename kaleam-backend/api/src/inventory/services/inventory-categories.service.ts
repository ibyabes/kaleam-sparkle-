import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InventoryCategory } from '../entities/inventory-category.entity';
import { CreateInventoryCategoryDto } from '../dto/create-inventory-category.dto';
import { UpdateInventoryCategoryDto } from '../dto/update-inventory-category.dto';

@Injectable()
export class InventoryCategoriesService {
  constructor(
    @InjectRepository(InventoryCategory)
    private categoryRepository: Repository<InventoryCategory>,
  ) {}

  async create(
    createCategoryDto: CreateInventoryCategoryDto,
    organizationId: string,
  ): Promise<InventoryCategory> {
    // Validate parent exists if provided
    if (createCategoryDto.parentId) {
      const parent = await this.categoryRepository.findOne({
        where: { id: createCategoryDto.parentId, organizationId },
      });
      if (!parent) {
        throw new NotFoundException(
          `Parent category with ID "${createCategoryDto.parentId}" not found`,
        );
      }
    }

    const category = this.categoryRepository.create({
      ...createCategoryDto,
      organizationId,
    });

    return this.categoryRepository.save(category);
  }

  async findAll(organizationId: string): Promise<InventoryCategory[]> {
    return this.categoryRepository.find({
      where: { organizationId, isActive: true },
      relations: ['parent', 'children'],
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string, organizationId: string): Promise<InventoryCategory> {
    const category = await this.categoryRepository.findOne({
      where: { id, organizationId },
      relations: ['parent', 'children', 'items'],
    });

    if (!category) {
      throw new NotFoundException(`Category with ID "${id}" not found`);
    }

    return category;
  }

  async update(
    id: string,
    updateCategoryDto: UpdateInventoryCategoryDto,
    organizationId: string,
  ): Promise<InventoryCategory> {
    const category = await this.findOne(id, organizationId);

    // Prevent circular reference
    if (updateCategoryDto.parentId === id) {
      throw new BadRequestException('Category cannot be its own parent');
    }

    // Validate parent exists if provided
    if (updateCategoryDto.parentId) {
      const parent = await this.categoryRepository.findOne({
        where: { id: updateCategoryDto.parentId, organizationId },
      });
      if (!parent) {
        throw new NotFoundException(
          `Parent category with ID "${updateCategoryDto.parentId}" not found`,
        );
      }
    }

    Object.assign(category, updateCategoryDto);
    return this.categoryRepository.save(category);
  }

  async remove(id: string, organizationId: string): Promise<void> {
    const category = await this.findOne(id, organizationId);

    // Check if category has items
    const itemCount = await this.categoryRepository
      .createQueryBuilder('category')
      .leftJoin('category.items', 'item')
      .where('category.id = :id', { id })
      .andWhere('item.isActive = :isActive', { isActive: true })
      .getCount();

    if (itemCount > 0) {
      throw new BadRequestException(
        'Cannot delete category with active items. Please reassign or deactivate items first.',
      );
    }

    // Check if category has children
    const childrenCount = category.children?.length || 0;
    if (childrenCount > 0) {
      throw new BadRequestException(
        'Cannot delete category with subcategories. Please delete or reassign subcategories first.',
      );
    }

    category.isActive = false;
    await this.categoryRepository.save(category);
  }
}

