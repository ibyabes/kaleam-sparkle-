import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Service } from './entities/service.entity';
import { ServiceGroup } from './entities/service-group.entity';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { CreateServiceGroupDto } from './dto/create-service-group.dto';
import { UpdateServiceGroupDto } from './dto/update-service-group.dto';

@Injectable()
export class ServicesService {
  constructor(
    @InjectRepository(Service)
    private serviceRepository: Repository<Service>,
    @InjectRepository(ServiceGroup)
    private serviceGroupRepository: Repository<ServiceGroup>,
  ) {}

  // Service Group methods
  async createServiceGroup(
    createServiceGroupDto: CreateServiceGroupDto,
    organizationId: string,
  ): Promise<ServiceGroup> {
    const serviceGroup = this.serviceGroupRepository.create({
      ...createServiceGroupDto,
      organizationId,
    });
    return this.serviceGroupRepository.save(serviceGroup);
  }

  async findAllServiceGroups(organizationId: string): Promise<ServiceGroup[]> {
    return this.serviceGroupRepository.find({
      where: { organizationId, isActive: true },
      relations: ['services'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOneServiceGroup(
    id: string,
    organizationId: string,
  ): Promise<ServiceGroup> {
    const serviceGroup = await this.serviceGroupRepository.findOne({
      where: { id, organizationId },
      relations: ['services', 'organization'],
    });

    if (!serviceGroup) {
      throw new NotFoundException(`Service group with ID "${id}" not found`);
    }

    return serviceGroup;
  }

  async updateServiceGroup(
    id: string,
    updateServiceGroupDto: UpdateServiceGroupDto,
    organizationId: string,
  ): Promise<ServiceGroup> {
    const serviceGroup = await this.findOneServiceGroup(id, organizationId);
    Object.assign(serviceGroup, updateServiceGroupDto);
    return this.serviceGroupRepository.save(serviceGroup);
  }

  async softDeleteServiceGroup(
    id: string,
    organizationId: string,
  ): Promise<void> {
    const serviceGroup = await this.findOneServiceGroup(id, organizationId);
    serviceGroup.isActive = false;
    await this.serviceGroupRepository.save(serviceGroup);
  }

  // Service methods
  async createService(
    createServiceDto: CreateServiceDto,
    organizationId: string,
  ): Promise<Service> {
    // Verify service group exists and belongs to organization
    const group = await this.serviceGroupRepository.findOne({
      where: { id: createServiceDto.groupId, organizationId },
    });

    if (!group) {
      throw new NotFoundException(
        `Service group with ID "${createServiceDto.groupId}" not found`,
      );
    }

    const service = this.serviceRepository.create({
      ...createServiceDto,
      organizationId,
      taxPercent: createServiceDto.taxPercent ?? 0,
    });
    return this.serviceRepository.save(service);
  }

  async findAllServices(organizationId: string): Promise<Service[]> {
    return this.serviceRepository.find({
      where: { organizationId, isActive: true },
      relations: ['group', 'organization'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOneService(id: string, organizationId: string): Promise<Service> {
    const service = await this.serviceRepository.findOne({
      where: { id, organizationId },
      relations: ['group', 'organization'],
    });

    if (!service) {
      throw new NotFoundException(`Service with ID "${id}" not found`);
    }

    return service;
  }

  async updateService(
    id: string,
    updateServiceDto: UpdateServiceDto,
    organizationId: string,
  ): Promise<Service> {
    const service = await this.findOneService(id, organizationId);

    // If groupId is being updated, verify it exists and belongs to organization
    if (updateServiceDto.groupId && updateServiceDto.groupId !== service.groupId) {
      const group = await this.serviceGroupRepository.findOne({
        where: { id: updateServiceDto.groupId, organizationId },
      });

      if (!group) {
        throw new NotFoundException(
          `Service group with ID "${updateServiceDto.groupId}" not found`,
        );
      }
    }

    Object.assign(service, updateServiceDto);
    return this.serviceRepository.save(service);
  }

  async softDeleteService(id: string, organizationId: string): Promise<void> {
    const service = await this.findOneService(id, organizationId);
    service.isActive = false;
    await this.serviceRepository.save(service);
  }
}

