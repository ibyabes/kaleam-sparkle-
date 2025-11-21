import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PermissionsService } from './services/permissions.service';
import { OrganizationsService } from '../organizations/organizations.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  
  try {
    const permissionsService = app.get(PermissionsService);
    const organizationsService = app.get(OrganizationsService);
    const userRepository = app.get(getRepositoryToken(User));

    console.log('🌱 Step 1: Seeding roles and permissions...');
    await permissionsService.seedAll();
    console.log('✅ Roles and permissions seeded');

    // Check if test admin user exists
    const testEmail = 'dev@test.com';
    const existingUser = await userRepository.findOne({
      where: { email: testEmail },
    });

    if (existingUser) {
      console.log('ℹ️  Test admin user already exists, skipping creation');
      await app.close();
      return;
    }

    console.log('🌱 Step 2: Creating test organization...');
    // Check if organization exists
    let organization;
    const orgName = 'شركة السعادة';
    const existingOrgs = await organizationsService.findAll();
    const existingOrg = existingOrgs.find(org => org.name === orgName);

    if (existingOrg) {
      organization = existingOrg;
      console.log('ℹ️  Organization already exists');
    } else {
      // Generate code from name
      const code = orgName
        .replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .substring(0, 20) || 'ORG-' + Date.now().toString().slice(-6);

      organization = await organizationsService.create({
        name: orgName,
        code: code.toUpperCase(),
        country: 'الأردن',
        timezone: 'Asia/Amman',
      });
      console.log('✅ Organization created:', organization.id);
    }

    console.log('🌱 Step 3: Creating test admin user...');
    // Get admin role
    const adminRole = await permissionsService.getRoleByName('admin');
    if (!adminRole) {
      throw new Error('Admin role not found. Please seed roles first.');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash('123456', 10);

    // Create user
    const user = userRepository.create({
      email: testEmail.toLowerCase(),
      password: hashedPassword,
      fullName: 'Dev',
      roleId: adminRole.id,
      roleEnum: 'admin' as any,
      organizationId: organization.id,
      isActive: true,
    });
    const savedUser = await userRepository.save(user);

    console.log('✅ Test admin user created:', savedUser.id);
    console.log('');
    console.log('🎉 Setup complete!');
    console.log('');
    console.log('Test Admin Credentials:');
    console.log('  Email: dev@test.com');
    console.log('  Password: 123456');
    console.log('  Organization: شركة السعادة');
    console.log('  Role: Admin (full permissions)');
    console.log('');

  } catch (error) {
    console.error('❌ Setup failed:', error);
    throw error;
  } finally {
    await app.close();
  }
}

bootstrap().catch((error) => {
  console.error('❌ Setup failed:', error);
  process.exit(1);
});

