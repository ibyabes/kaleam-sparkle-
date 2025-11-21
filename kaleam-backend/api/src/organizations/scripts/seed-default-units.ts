/**
 * Script to add default units of measure to all existing organizations
 * Run this script once to add default units to organizations that were created before this feature
 * 
 * Usage: npm run seed:default-units
 */

import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app.module';
import { UnitsOfMeasureService } from '../../inventory/services/units-of-measure.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Organization } from '../entities/organization.entity';
import { Repository } from 'typeorm';

async function seedDefaultUnits() {
  const app = await NestFactory.createApplicationContext(AppModule);
  
  const unitsOfMeasureService = app.get(UnitsOfMeasureService);
  const organizationRepository = app.get<Repository<Organization>>(
    getRepositoryToken(Organization),
  );

  try {
    // Get all organizations (including inactive ones)
    const organizations = await organizationRepository.find();
    
    console.log(`Found ${organizations.length} organizations`);

    let successCount = 0;
    let errorCount = 0;

    for (const org of organizations) {
      try {
        const units = await unitsOfMeasureService.createDefaultUnits(org.id);
        console.log(
          `✅ Organization "${org.name}" (${org.id}): Created ${units.length} default units`,
        );
        successCount++;
      } catch (error) {
        console.error(
          `❌ Organization "${org.name}" (${org.id}): Failed to create default units`,
          error,
        );
        errorCount++;
      }
    }

    console.log('\n=== Summary ===');
    console.log(`✅ Success: ${successCount} organizations`);
    console.log(`❌ Errors: ${errorCount} organizations`);
    console.log(`📊 Total: ${organizations.length} organizations`);
  } catch (error) {
    console.error('Error seeding default units:', error);
    process.exit(1);
  } finally {
    await app.close();
  }
}

seedDefaultUnits();

