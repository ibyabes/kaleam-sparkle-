import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrganizationsService } from './organizations.service';
import { OrganizationsController } from './organizations.controller';
import { Organization } from './entities/organization.entity';
import { OrganizationFeature } from './entities/organization-feature.entity';
import { OrganizationLoyaltySettings } from './entities/organization-loyalty-settings.entity';
import { StorageModule } from '../storage/storage.module';
import { InventoryModule } from '../inventory/inventory.module';
import { FeaturesService } from './services/features.service';
import { FeaturesController } from './controllers/features.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Organization, OrganizationFeature, OrganizationLoyaltySettings]),
    StorageModule,
    InventoryModule,
  ],
  controllers: [OrganizationsController, FeaturesController],
  providers: [OrganizationsService, FeaturesService],
  exports: [OrganizationsService, FeaturesService],
})
export class OrganizationsModule {}

