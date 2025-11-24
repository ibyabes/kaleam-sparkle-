import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';

export const getTypeOrmConfig = (configService: ConfigService): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: configService.get<string>('DB_HOST', 'localhost'),
  port: configService.get<number>('DB_PORT', 5432),
  username: configService.get<string>('DB_USER', 'postgres'),
  password: configService.get<string>('DB_PASS', 'password'),
  database: configService.get<string>('DB_NAME', 'kaleamwash'),
  synchronize: false, // Disabled to prevent schema conflicts with existing data
  autoLoadEntities: true,
  logging: configService.get<string>('NODE_ENV') === 'development',
});

