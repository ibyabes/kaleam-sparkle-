import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { SuperAdminUser } from './entities/super-admin-user.entity';
import { Subscription } from './entities/subscription.entity';
import { Organization } from '../organizations/entities/organization.entity';
import { User } from '../auth/entities/user.entity';
import { WorkOrder } from '../work-orders/entities/work-order.entity';
import { Invoice } from '../invoices/entities/invoice.entity';
import { Payment } from '../payments/entities/payment.entity';
import { LoyaltyCard } from '../loyalty/entities/loyalty-card.entity';
import { Service } from '../services/entities/service.entity';
import { SuperAdminLoginDto } from './dto/login.dto';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import { UpdateOrganizationStatusDto } from './dto/update-organization-status.dto';
import { AssignSubscriptionDto } from './dto/assign-subscription.dto';
import { SuperAdminJwtPayload } from './strategies/super-admin-jwt.strategy';
import { SubscriptionStatus } from './entities/subscription.entity';
import { FeaturesService } from '../organizations/services/features.service';
import { FeatureKey } from '../organizations/entities/organization-feature.entity';

@Injectable()
export class SuperAdminService {
  constructor(
    @InjectRepository(SuperAdminUser)
    private superAdminRepository: Repository<SuperAdminUser>,
    @InjectRepository(Subscription)
    private subscriptionRepository: Repository<Subscription>,
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(WorkOrder)
    private workOrderRepository: Repository<WorkOrder>,
    @InjectRepository(Invoice)
    private invoiceRepository: Repository<Invoice>,
    @InjectRepository(Payment)
    private paymentRepository: Repository<Payment>,
    @InjectRepository(LoyaltyCard)
    private loyaltyCardRepository: Repository<LoyaltyCard>,
    @InjectRepository(Service)
    private serviceRepository: Repository<Service>,
    private jwtService: JwtService,
    private featuresService: FeaturesService,
  ) {}

  async login(loginDto: SuperAdminLoginDto) {
    const { email, password } = loginDto;
    const normalizedEmail = email.toLowerCase().trim();

    const admin = await this.superAdminRepository.findOne({
      where: { email: normalizedEmail },
      select: ['id', 'email', 'password', 'isActive'],
    });

    if (!admin || !admin.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, admin.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: SuperAdminJwtPayload = {
      adminId: admin.id,
      email: admin.email,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      admin: {
        id: admin.id,
        email: admin.email,
      },
    };
  }

  async getDashboardStats() {
    const [
      totalOrganizations,
      activeOrganizations,
      suspendedOrganizations,
      totalUsers,
      totalSubscriptions,
      activeSubscriptions,
      expiredSubscriptions,
    ] = await Promise.all([
      this.organizationRepository.count(),
      this.organizationRepository.count({ where: { isActive: true } }),
      this.organizationRepository.count({ where: { isActive: false } }),
      this.userRepository.count(),
      this.subscriptionRepository.count(),
      this.subscriptionRepository.count({ where: { status: SubscriptionStatus.ACTIVE } }),
      this.subscriptionRepository.count({ where: { status: SubscriptionStatus.EXPIRED } }),
    ]);

    // Get recent signups (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentSignups = await this.organizationRepository
      .createQueryBuilder('org')
      .where('org.createdAt >= :date', { date: thirtyDaysAgo })
      .orderBy('org.createdAt', 'DESC')
      .take(10)
      .getMany();

    return {
      totalOrganizations,
      activeOrganizations,
      suspendedOrganizations,
      totalUsers,
      totalSubscriptions,
      activeSubscriptions,
      expiredSubscriptions,
      recentSignups: recentSignups.map((org) => ({
        id: org.id,
        name: org.name,
        country: org.country,
        createdAt: org.createdAt,
      })),
    };
  }

  async getAllOrganizations() {
    return this.organizationRepository.find({
      relations: ['subscription'],
      order: { createdAt: 'DESC' },
    });
  }

  async getOrganizationById(id: string) {
    const organization = await this.organizationRepository.findOne({
      where: { id },
      relations: ['subscription'],
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    // Get counts
    const [usersCount, workOrdersCount, invoicesCount, paymentsCount, loyaltyCardsCount, servicesCount] =
      await Promise.all([
        this.userRepository.count({ where: { organizationId: id } }),
        this.workOrderRepository.count({ where: { organizationId: id } }),
        this.invoiceRepository.count({ where: { organizationId: id } }),
        this.paymentRepository.count({ where: { organizationId: id } }),
        this.loyaltyCardRepository.count({ where: { organizationId: id } }),
        this.serviceRepository.count({ where: { organizationId: id } }),
      ]);

    return {
      ...organization,
      stats: {
        usersCount,
        workOrdersCount,
        invoicesCount,
        paymentsCount,
        loyaltyCardsCount,
        servicesCount,
      },
    };
  }

  async updateOrganizationStatus(id: string, dto: UpdateOrganizationStatusDto) {
    const organization = await this.organizationRepository.findOne({
      where: { id },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    organization.isActive = dto.isActive;
    return this.organizationRepository.save(organization);
  }

  async assignSubscription(organizationId: string, dto: AssignSubscriptionDto) {
    const organization = await this.organizationRepository.findOne({
      where: { id: organizationId },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    const subscription = await this.subscriptionRepository.findOne({
      where: { id: dto.subscriptionId },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    organization.subscriptionId = dto.subscriptionId;
    if (dto.expiresAt) {
      organization.subscriptionExpiresAt = new Date(dto.expiresAt);
    }

    return this.organizationRepository.save(organization);
  }

  async deleteOrganization(id: string) {
    const organization = await this.organizationRepository.findOne({
      where: { id },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    // Soft delete
    organization.isActive = false;
    return this.organizationRepository.save(organization);
  }

  async getOrganizationUsers(organizationId: string) {
    const organization = await this.organizationRepository.findOne({
      where: { id: organizationId },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return this.userRepository.find({
      where: { organizationId },
      relations: ['role'],
      select: ['id', 'email', 'fullName', 'roleEnum', 'isActive', 'createdAt'],
    });
  }

  async getAllSubscriptions() {
    return this.subscriptionRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async getSubscriptionById(id: string) {
    const subscription = await this.subscriptionRepository.findOne({
      where: { id },
      relations: ['organizations'],
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    return subscription;
  }

  async createSubscription(dto: CreateSubscriptionDto) {
    const subscription = this.subscriptionRepository.create(dto);
    return this.subscriptionRepository.save(subscription);
  }

  async updateSubscription(id: string, dto: UpdateSubscriptionDto) {
    const subscription = await this.subscriptionRepository.findOne({
      where: { id },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    Object.assign(subscription, dto);
    return this.subscriptionRepository.save(subscription);
  }

  async deleteSubscription(id: string) {
    const subscription = await this.subscriptionRepository.findOne({
      where: { id },
      relations: ['organizations'],
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    if (subscription.organizations && subscription.organizations.length > 0) {
      throw new BadRequestException(
        'Cannot delete subscription that is assigned to organizations',
      );
    }

    return this.subscriptionRepository.remove(subscription);
  }

  // FEATURES
  async toggleOrganizationFeature(
    organizationId: string,
    featureKey: string,
    isEnabled: boolean,
  ) {
    // Verify organization exists
    const organization = await this.organizationRepository.findOne({
      where: { id: organizationId },
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID "${organizationId}" not found`);
    }

    return this.featuresService.toggleFeature(
      organizationId,
      featureKey as FeatureKey,
      isEnabled,
    );
  }

  async getOrganizationFeatures(organizationId: string) {
    // Verify organization exists
    const organization = await this.organizationRepository.findOne({
      where: { id: organizationId },
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID "${organizationId}" not found`);
    }

    return this.featuresService.getOrganizationFeatures(organizationId);
  }
}

