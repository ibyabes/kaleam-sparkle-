import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SuperAdminController } from './super-admin.controller';
import { SuperAdminService } from './super-admin.service';
import { SuperAdminUser } from './entities/super-admin-user.entity';
import { Subscription } from './entities/subscription.entity';
import { SuperAdminJwtStrategy } from './strategies/super-admin-jwt.strategy';
import { Organization } from '../organizations/entities/organization.entity';
import { User } from '../auth/entities/user.entity';
import { WorkOrder } from '../work-orders/entities/work-order.entity';
import { Invoice } from '../invoices/entities/invoice.entity';
import { Payment } from '../payments/entities/payment.entity';
import { LoyaltyCard } from '../loyalty/entities/loyalty-card.entity';
import { Service } from '../services/entities/service.entity';
import { OrganizationsModule } from '../organizations/organizations.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SuperAdminUser,
      Subscription,
      Organization,
      User,
      WorkOrder,
      Invoice,
      Payment,
      LoyaltyCard,
      Service,
    ]),
    OrganizationsModule,
    PassportModule.register({ defaultStrategy: 'super-admin-jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        return {
          secret: configService.get<string>('JWT_SECRET', 'your-secret-key-change-in-production'),
          signOptions: {
            expiresIn: '7d',
          },
        } as any;
      },
      inject: [ConfigService],
    }),
  ],
  controllers: [SuperAdminController],
  providers: [SuperAdminService, SuperAdminJwtStrategy],
  exports: [SuperAdminService],
})
export class SuperAdminModule {}

