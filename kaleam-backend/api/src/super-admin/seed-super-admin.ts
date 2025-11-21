import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { SuperAdminUser } from './entities/super-admin-user.entity';

async function seedSuperAdmin() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASS || 'password',
    database: process.env.DB_NAME || 'kaleamwash',
    entities: [SuperAdminUser],
    synchronize: true, // Enable to create table if it doesn't exist
  });

  try {
    await dataSource.initialize();
    console.log('✅ Database connected');

    const superAdminRepository = dataSource.getRepository(SuperAdminUser);

    // Check if super admin already exists
    const existingAdmin = await superAdminRepository.findOne({
      where: { email: 'super@admin.com' },
    });

    if (existingAdmin) {
      console.log('ℹ️  Super admin already exists');
      await dataSource.destroy();
      return;
    }

    // Create super admin
    const hashedPassword = await bcrypt.hash('Super1234', 10);
    const superAdmin = superAdminRepository.create({
      email: 'super@admin.com',
      password: hashedPassword,
      isActive: true,
    });

    await superAdminRepository.save(superAdmin);
    console.log('✅ Super admin created successfully!');
    console.log('   Email: super@admin.com');
    console.log('   Password: Super1234');

    await dataSource.destroy();
  } catch (error) {
    console.error('❌ Error seeding super admin:', error);
    await dataSource.destroy();
    process.exit(1);
  }
}

seedSuperAdmin();

