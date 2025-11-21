import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PermissionsService } from './services/permissions.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const permissionsService = app.get(PermissionsService);

  try {
    console.log('🌱 Seeding roles and permissions...');
    await permissionsService.seedAll();
    console.log('🎉 Seeding complete!');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    await app.close();
  }
}

bootstrap().catch((error) => {
  console.error('❌ Seeding failed:', error);
  process.exit(1);
});

