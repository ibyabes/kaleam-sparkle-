import {
  Injectable,
  NotFoundException,
  ConflictException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from './entities/organization.entity';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { StorageService } from '../storage/storage.service';
import { UnitsOfMeasureService } from '../inventory/services/units-of-measure.service';
import { FeaturesService } from './services/features.service';
import { FeatureKey } from './entities/organization-feature.entity';
import { OrganizationLoyaltySettings } from './entities/organization-loyalty-settings.entity';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
    @InjectRepository(OrganizationLoyaltySettings)
    private loyaltySettingsRepository: Repository<OrganizationLoyaltySettings>,
    private storageService: StorageService,
    @Inject(forwardRef(() => UnitsOfMeasureService))
    private unitsOfMeasureService: UnitsOfMeasureService,
    private featuresService: FeaturesService,
  ) {}

  async create(createOrganizationDto: CreateOrganizationDto): Promise<Organization> {
    // Check if code already exists
    const existingOrg = await this.organizationRepository.findOne({
      where: { code: createOrganizationDto.code },
    });

    if (existingOrg) {
      throw new ConflictException(
        `Organization with code "${createOrganizationDto.code}" already exists`,
      );
    }

    const organization = this.organizationRepository.create(createOrganizationDto);
    const savedOrganization = await this.organizationRepository.save(organization);

    // Initialize storage directories for the new organization
    try {
      this.storageService.initializeOrganizationDirectories(savedOrganization.id);
    } catch (error) {
      // Log error but don't fail organization creation
      console.error(
        `Failed to initialize storage directories for organization ${savedOrganization.id}:`,
        error,
      );
    }

    // Create default units of measure for the new organization
    try {
      await this.unitsOfMeasureService.createDefaultUnits(savedOrganization.id);
      console.log(
        `✅ Default units of measure created for organization ${savedOrganization.id}`,
      );
    } catch (error) {
      // Log error but don't fail organization creation
      console.error(
        `Failed to create default units of measure for organization ${savedOrganization.id}:`,
        error,
      );
    }

    // Enable accounting_system by default for new organizations (development)
    try {
      await this.featuresService.toggleFeature(
        savedOrganization.id,
        FeatureKey.ACCOUNTING_SYSTEM,
        true,
      );
      console.log(
        `✅ Accounting system enabled for organization ${savedOrganization.id}`,
      );
    } catch (error) {
      // Log error but don't fail organization creation
      console.error(
        `Failed to enable accounting system for organization ${savedOrganization.id}:`,
        error,
      );
    }

    return savedOrganization;
  }

  async findAll(): Promise<Organization[]> {
    return this.organizationRepository.find({
      where: { isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Organization> {
    const organization = await this.organizationRepository.findOne({
      where: { id },
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID "${id}" not found`);
    }

    return organization;
  }

  async update(
    id: string,
    updateOrganizationDto: UpdateOrganizationDto,
  ): Promise<Organization> {
    const organization = await this.findOne(id);

    // Check if code is being updated and if it conflicts
    if (updateOrganizationDto.code && updateOrganizationDto.code !== organization.code) {
      const existingOrg = await this.organizationRepository.findOne({
        where: { code: updateOrganizationDto.code },
      });

      if (existingOrg) {
        throw new ConflictException(
          `Organization with code "${updateOrganizationDto.code}" already exists`,
        );
      }
    }

    Object.assign(organization, updateOrganizationDto);
    return this.organizationRepository.save(organization);
  }

  async remove(id: string): Promise<void> {
    const organization = await this.findOne(id);
    organization.isActive = false;
    await this.organizationRepository.save(organization);
  }

  // Loyalty Settings
  async getLoyaltySettings(organizationId: string): Promise<OrganizationLoyaltySettings> {
    let settings = await this.loyaltySettingsRepository.findOne({
      where: { organizationId },
    });

    if (!settings) {
      // Create default settings
      settings = this.loyaltySettingsRepository.create({
        organizationId,
        moduleEnabled: false,
        allowMultipleCards: true,
      });
      settings = await this.loyaltySettingsRepository.save(settings);
    }

    return settings;
  }

  async updateLoyaltySettings(
    organizationId: string,
    moduleEnabled: boolean,
    allowMultipleCards?: boolean,
  ): Promise<OrganizationLoyaltySettings> {
    let settings = await this.loyaltySettingsRepository.findOne({
      where: { organizationId },
    });

    if (!settings) {
      settings = this.loyaltySettingsRepository.create({
        organizationId,
        moduleEnabled,
        allowMultipleCards: allowMultipleCards !== undefined ? allowMultipleCards : true,
      });
    } else {
      settings.moduleEnabled = moduleEnabled;
      if (allowMultipleCards !== undefined) {
        settings.allowMultipleCards = allowMultipleCards;
      }
    }

    return this.loyaltySettingsRepository.save(settings);
  }
}

