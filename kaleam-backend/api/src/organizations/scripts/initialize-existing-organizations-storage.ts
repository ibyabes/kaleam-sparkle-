import { DataSource } from 'typeorm';
import { Organization } from '../entities/organization.entity';
import * as fs from 'fs';
import * as path from 'path';
import { StorageBucket } from '../../storage/dto/upload-file.dto';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env' });

async function initializeExistingOrganizationsStorage() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASS || 'password',
    database: process.env.DB_NAME || 'kaleamwash',
    entities: [Organization],
    synchronize: false,
  });

  try {
    await dataSource.initialize();
    console.log('✅ Database connected');

    const organizationRepository = dataSource.getRepository(Organization);
    const organizations = await organizationRepository.find({
      where: { isActive: true },
    });

    console.log(`📦 Found ${organizations.length} active organizations`);

    const uploadPath = process.env.UPLOAD_PATH || './uploads';
    let initializedCount = 0;
    let errorCount = 0;

    for (const org of organizations) {
      try {
        // Create directories for all buckets
        Object.values(StorageBucket).forEach((bucket) => {
          const bucketPath = path.join(uploadPath, bucket, org.id);
          if (!fs.existsSync(bucketPath)) {
            fs.mkdirSync(bucketPath, { recursive: true });
            console.log(`  ✅ Created: ${bucketPath}`);
          } else {
            console.log(`  ℹ️  Already exists: ${bucketPath}`);
          }
        });
        initializedCount++;
        console.log(`✅ Initialized storage for organization: ${org.name} (${org.id})`);
      } catch (error) {
        errorCount++;
        console.error(
          `❌ Failed to initialize storage for organization ${org.name} (${org.id}):`,
          error,
        );
      }
    }

    console.log('\n📊 Summary:');
    console.log(`  ✅ Successfully initialized: ${initializedCount}`);
    console.log(`  ❌ Errors: ${errorCount}`);
    console.log(`  📁 Total organizations: ${organizations.length}`);

    await dataSource.destroy();
  } catch (error) {
    console.error('❌ Error:', error);
    await dataSource.destroy();
    process.exit(1);
  }
}

initializeExistingOrganizationsStorage();

