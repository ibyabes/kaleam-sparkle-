/**
 * Script to enable accounting_system feature for all existing organizations
 * Run: npm run enable-accounting-for-all
 */

import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { OrganizationFeature, FeatureKey } from '../entities/organization-feature.entity';
import { Organization } from '../entities/organization.entity';
import { Account } from '../../accounts/entities/account.entity';
import { Subscription } from '../../super-admin/entities/subscription.entity';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../../.env') });

async function enableAccountingForAll() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASS || 'password',
    database: process.env.DB_NAME || 'kaleamwash',
    entities: [Organization, OrganizationFeature, Account, Subscription],
    synchronize: false,
  });

  try {
    await dataSource.initialize();
    console.log('✅ Database connected');

    const orgRepo = dataSource.getRepository(Organization);
    const featureRepo = dataSource.getRepository(OrganizationFeature);

    const organizations = await orgRepo.find({
      select: ['id', 'name'],
    });

    console.log(`\n📊 Found ${organizations.length} organizations`);

    let enabled = 0;
    let created = 0;
    let alreadyEnabled = 0;

    for (const org of organizations) {
      let feature = await featureRepo.findOne({
        where: {
          organizationId: org.id,
          featureKey: FeatureKey.ACCOUNTING_SYSTEM,
        },
      });

      if (!feature) {
        feature = featureRepo.create({
          organizationId: org.id,
          featureKey: FeatureKey.ACCOUNTING_SYSTEM,
          isEnabled: true,
        });
        await featureRepo.save(feature);
        created++;
        console.log(`  ✅ Created and enabled for: ${org.name} (${org.id})`);
      } else if (!feature.isEnabled) {
        feature.isEnabled = true;
        await featureRepo.save(feature);
        enabled++;
        console.log(`  ✅ Enabled for: ${org.name} (${org.id})`);
      } else {
        alreadyEnabled++;
        console.log(`  ℹ️  Already enabled: ${org.name} (${org.id})`);
      }
    }

    console.log(`\n📈 Summary:`);
    console.log(`  - Created: ${created}`);
    console.log(`  - Enabled: ${enabled}`);
    console.log(`  - Already enabled: ${alreadyEnabled}`);
    console.log(`  - Total: ${organizations.length}`);

    await dataSource.destroy();
    console.log('\n✅ Done!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    await dataSource.destroy();
    process.exit(1);
  }
}

enableAccountingForAll();

