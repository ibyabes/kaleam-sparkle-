import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { LoyaltyProgram, ProgramType, VehicleType } from './entities/loyalty-program.entity';
import { LoyaltyCard, LoyaltyCardStatus } from './entities/loyalty-card.entity';
import { LoyaltyTransaction, TransactionType } from './entities/loyalty-transaction.entity';
import { CreateLoyaltyProgramDto } from './dto/create-loyalty-program.dto';
import { UpdateLoyaltyProgramDto } from './dto/update-loyalty-program.dto';
import { CreateLoyaltyCardDto } from './dto/create-loyalty-card.dto';
import { UpdateLoyaltyCardDto } from './dto/update-loyalty-card.dto';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { Customer } from '../customers/entities/customer.entity';
import { Vehicle } from '../customers/entities/vehicle.entity';
import { WorkOrder, WorkOrderStatus } from '../work-orders/entities/work-order.entity';
import { WorkOrderItem } from '../work-orders/entities/work-order-item.entity';
import { Invoice, InvoiceStatus } from '../invoices/entities/invoice.entity';
import { InvoiceItem, InvoiceItemType } from '../invoices/entities/invoice-item.entity';
import { WorkOrdersService } from '../work-orders/work-orders.service';
import { InvoicesService } from '../invoices/invoices.service';
import { AccountsService } from '../accounts/accounts.service';
import { Service } from '../services/entities/service.entity';
import { ServiceGroup } from '../services/entities/service-group.entity';
import { ReferenceType } from '../accounts/entities/journal-entry.entity';

@Injectable()
export class LoyaltyService {
  constructor(
    @InjectRepository(LoyaltyProgram)
    private loyaltyProgramRepository: Repository<LoyaltyProgram>,
    @InjectRepository(LoyaltyCard)
    private loyaltyCardRepository: Repository<LoyaltyCard>,
    @InjectRepository(LoyaltyTransaction)
    private loyaltyTransactionRepository: Repository<LoyaltyTransaction>,
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    @InjectRepository(Vehicle)
    private vehicleRepository: Repository<Vehicle>,
    @InjectRepository(Service)
    private serviceRepository: Repository<Service>,
    @InjectRepository(ServiceGroup)
    private serviceGroupRepository: Repository<ServiceGroup>,
    @InjectRepository(WorkOrder)
    private workOrderRepository: Repository<WorkOrder>,
    @InjectRepository(WorkOrderItem)
    private workOrderItemRepository: Repository<WorkOrderItem>,
    @InjectRepository(Invoice)
    private invoiceRepository: Repository<Invoice>,
    @InjectRepository(InvoiceItem)
    private invoiceItemRepository: Repository<InvoiceItem>,
    @Inject(forwardRef(() => WorkOrdersService))
    private workOrdersService: WorkOrdersService,
    @Inject(forwardRef(() => InvoicesService))
    private invoicesService: InvoicesService,
    @Inject(forwardRef(() => AccountsService))
    private accountsService: AccountsService,
    private dataSource: DataSource,
  ) {}

  // Programs

  async createProgram(
    createProgramDto: CreateLoyaltyProgramDto,
    user: JwtPayload,
  ): Promise<LoyaltyProgram> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    // Validate program type requirements
    if (createProgramDto.programType === ProgramType.PUNCH_CARD) {
      if (!createProgramDto.requiredVisits || createProgramDto.requiredVisits < 1) {
        throw new BadRequestException(
          'Punch card programs require requiredVisits to be at least 1',
        );
      }
    } else if (createProgramDto.programType === ProgramType.PREPAID_PACKAGE) {
      if (!createProgramDto.totalCredits || createProgramDto.totalCredits < 1) {
        throw new BadRequestException(
          'Prepaid package programs require totalCredits to be at least 1',
        );
      }
      if (!createProgramDto.packagePrice || createProgramDto.packagePrice <= 0) {
        throw new BadRequestException(
          'Prepaid package programs require packagePrice to be greater than 0',
        );
      }
    }

    // Validate service/serviceGroup if provided
    if (createProgramDto.applicableServiceId && createProgramDto.applicableServiceGroupId) {
      throw new BadRequestException(
        'Cannot specify both applicableServiceId and applicableServiceGroupId',
      );
    }

    if (createProgramDto.applicableServiceId) {
      const service = await this.serviceRepository.findOne({
        where: { id: createProgramDto.applicableServiceId, organizationId },
      });
      if (!service) {
        throw new NotFoundException(
          `Service with ID "${createProgramDto.applicableServiceId}" not found`,
        );
      }
    }

    if (createProgramDto.applicableServiceGroupId) {
      const group = await this.serviceGroupRepository.findOne({
        where: { id: createProgramDto.applicableServiceGroupId, organizationId },
      });
      if (!group) {
        throw new NotFoundException(
          `Service group with ID "${createProgramDto.applicableServiceGroupId}" not found`,
        );
      }
    }

    const program = this.loyaltyProgramRepository.create({
      ...createProgramDto,
      organizationId,
      validFrom: createProgramDto.validFrom ? new Date(createProgramDto.validFrom) : null,
      validTo: createProgramDto.validTo ? new Date(createProgramDto.validTo) : null,
    });

    return this.loyaltyProgramRepository.save(program);
  }

  async findAllPrograms(user: JwtPayload): Promise<LoyaltyProgram[]> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    return this.loyaltyProgramRepository.find({
      where: { organizationId },
      relations: ['organization', 'applicableServiceGroup', 'applicableService'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOneProgram(id: string, user: JwtPayload): Promise<LoyaltyProgram> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    const program = await this.loyaltyProgramRepository.findOne({
      where: { id, organizationId },
      relations: ['organization', 'applicableServiceGroup', 'applicableService'],
    });

    if (!program) {
      throw new NotFoundException(`Loyalty program with ID "${id}" not found`);
    }

    return program;
  }

  async updateProgram(
    id: string,
    updateProgramDto: UpdateLoyaltyProgramDto,
    user: JwtPayload,
  ): Promise<LoyaltyProgram> {
    const program = await this.findOneProgram(id, user);

    // Validate if changing program type
    if (updateProgramDto.programType) {
      if (updateProgramDto.programType === ProgramType.PUNCH_CARD && !program.requiredVisits) {
        throw new BadRequestException(
          'Cannot change to punch card type without requiredVisits',
        );
      }
      if (
        updateProgramDto.programType === ProgramType.PREPAID_PACKAGE &&
        !program.totalCredits
      ) {
        throw new BadRequestException(
          'Cannot change to prepaid package type without totalCredits',
        );
      }
    }

    // Validate packagePrice if updating prepaid package
    if (
      (updateProgramDto.programType === ProgramType.PREPAID_PACKAGE ||
        program.programType === ProgramType.PREPAID_PACKAGE) &&
      updateProgramDto.packagePrice !== undefined &&
      updateProgramDto.packagePrice <= 0
    ) {
      throw new BadRequestException(
        'Prepaid package programs require packagePrice to be greater than 0',
      );
    }

    Object.assign(program, {
      ...updateProgramDto,
      validFrom: updateProgramDto.validFrom
        ? new Date(updateProgramDto.validFrom)
        : program.validFrom,
      validTo: updateProgramDto.validTo ? new Date(updateProgramDto.validTo) : program.validTo,
    });

    return this.loyaltyProgramRepository.save(program);
  }

  async softDeleteProgram(id: string, user: JwtPayload): Promise<void> {
    const program = await this.findOneProgram(id, user);

    // Check if program has active cards
    const activeCardsCount = await this.loyaltyCardRepository.count({
      where: { programId: id, status: LoyaltyCardStatus.ACTIVE },
    });

    if (activeCardsCount > 0) {
      throw new BadRequestException(
        `Cannot delete program with ${activeCardsCount} active card(s). Please deactivate it instead.`,
      );
    }

    program.isActive = false;
    await this.loyaltyProgramRepository.save(program);
  }

  // Cards

  async createCard(
    createCardDto: CreateLoyaltyCardDto,
    user: JwtPayload,
  ): Promise<LoyaltyCard> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    // Validate program
    const program = await this.loyaltyProgramRepository.findOne({
      where: { id: createCardDto.programId, organizationId },
    });

    if (!program) {
      throw new NotFoundException(
        `Loyalty program with ID "${createCardDto.programId}" not found`,
      );
    }

    if (!program.isActive) {
      throw new BadRequestException('Cannot create card for an inactive program');
    }

    // Validate dates
    const now = new Date();
    if (program.validFrom && new Date(program.validFrom) > now) {
      throw new BadRequestException('Program is not yet valid');
    }

    if (program.validTo && new Date(program.validTo) < now) {
      throw new BadRequestException('Program has expired');
    }

    // Validate customer
    const customer = await this.customerRepository.findOne({
      where: { id: createCardDto.customerId, organizationId },
    });

    if (!customer) {
      throw new NotFoundException(
        `Customer with ID "${createCardDto.customerId}" not found`,
      );
    }

    // Validate vehicle if provided
    if (createCardDto.vehicleId) {
      const vehicle = await this.vehicleRepository.findOne({
        where: { id: createCardDto.vehicleId, customerId: createCardDto.customerId },
      });

      if (!vehicle) {
        throw new NotFoundException(
          `Vehicle with ID "${createCardDto.vehicleId}" not found for this customer`,
        );
      }
    }

    // Check maxCardsPerCustomer
    if (program.maxCardsPerCustomer) {
      const existingCardsCount = await this.loyaltyCardRepository.count({
        where: {
          programId: program.id,
          customerId: createCardDto.customerId,
          status: LoyaltyCardStatus.ACTIVE,
        },
      });

      if (existingCardsCount >= program.maxCardsPerCustomer) {
        throw new BadRequestException(
          `Maximum ${program.maxCardsPerCustomer} card(s) allowed per customer for this program`,
        );
      }
    }

    // Initialize card based on program type
    const remainingCredits =
      program.programType === ProgramType.PREPAID_PACKAGE ? program.totalCredits : null;

    // Calculate expiration date if program has validTo
    let expiresAt: Date | null = null;
    if (createCardDto.expiresAt) {
      expiresAt = new Date(createCardDto.expiresAt);
    } else if (program.validTo) {
      expiresAt = new Date(program.validTo);
    }

    const card = this.loyaltyCardRepository.create({
      organizationId,
      programId: program.id,
      customerId: createCardDto.customerId,
      vehicleId: createCardDto.vehicleId || null,
      currentVisits: 0,
      remainingCredits,
      totalUsed: 0,
      status: LoyaltyCardStatus.ACTIVE,
      startedAt: new Date(),
      expiresAt,
      notes: createCardDto.notes || null,
    });

    const savedCard = await this.loyaltyCardRepository.save(card);

    // Record purchase/activation transaction
    await this.recordTransaction(
      organizationId,
      savedCard,
      TransactionType.EARN,
      program.programType === ProgramType.PREPAID_PACKAGE ? (program.totalCredits || 0) : 0,
      false,
      null,
      null,
      `Card purchased/activated`,
    );

    return savedCard;
  }

  async findAllCards(
    user: JwtPayload,
    filters?: {
      customerId?: string;
      vehicleId?: string;
      programId?: string;
      status?: LoyaltyCardStatus;
    },
  ): Promise<LoyaltyCard[]> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    const queryBuilder = this.loyaltyCardRepository
      .createQueryBuilder('card')
      .where('card.organizationId = :organizationId', { organizationId })
      .leftJoinAndSelect('card.program', 'program')
      .leftJoinAndSelect('card.customer', 'customer')
      .leftJoinAndSelect('card.vehicle', 'vehicle')
      .leftJoinAndSelect('card.organization', 'organization')
      .orderBy('card.createdAt', 'DESC');

    if (filters?.customerId) {
      queryBuilder.andWhere('card.customerId = :customerId', {
        customerId: filters.customerId,
      });
    }

    if (filters?.vehicleId) {
      queryBuilder.andWhere('card.vehicleId = :vehicleId', {
        vehicleId: filters.vehicleId,
      });
    }

    if (filters?.programId) {
      queryBuilder.andWhere('card.programId = :programId', {
        programId: filters.programId,
      });
    }

    if (filters?.status) {
      queryBuilder.andWhere('card.status = :status', { status: filters.status });
    }

    return queryBuilder.getMany();
  }

  async findOneCard(id: string, user: JwtPayload): Promise<LoyaltyCard> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    const card = await this.loyaltyCardRepository.findOne({
      where: { id, organizationId },
      relations: ['program', 'customer', 'vehicle', 'organization'],
    });

    if (!card) {
      throw new NotFoundException(`Loyalty card with ID "${id}" not found`);
    }

    return card;
  }

  async findCustomerCards(customerId: string, user: JwtPayload): Promise<LoyaltyCard[]> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    // Verify customer belongs to the same organization
    const customer = await this.customerRepository.findOne({
      where: { id: customerId, organizationId },
    });

    if (!customer) {
      throw new NotFoundException(
        `Customer with ID "${customerId}" not found in your organization`,
      );
    }

    return this.findAllCards(user, { customerId });
  }

  async updateCard(
    id: string,
    updateCardDto: UpdateLoyaltyCardDto,
    user: JwtPayload,
  ): Promise<LoyaltyCard> {
    const card = await this.findOneCard(id, user);

    if (updateCardDto.status !== undefined) {
      card.status = updateCardDto.status;
    }

    if (updateCardDto.notes !== undefined) {
      card.notes = updateCardDto.notes;
    }

    if (updateCardDto.expiresAt !== undefined) {
      card.expiresAt = updateCardDto.expiresAt ? new Date(updateCardDto.expiresAt) : null;
    }

    return this.loyaltyCardRepository.save(card);
  }

  async changeCardStatus(
    id: string,
    status: LoyaltyCardStatus,
    user: JwtPayload,
  ): Promise<LoyaltyCard> {
    const card = await this.findOneCard(id, user);
    const oldStatus = card.status;
    card.status = status;
    const savedCard = await this.loyaltyCardRepository.save(card);

    // Record status change transaction if status changed
    if (oldStatus !== status) {
      await this.recordTransaction(
        card.organizationId,
        card,
        TransactionType.REVERSAL,
        0,
        false,
        null,
        null,
        `Status changed from ${oldStatus} to ${status}`,
      );
    }

    return savedCard;
  }

  // Auto-update card statuses (expired, used up)
  async updateCardStatuses(organizationId: string): Promise<void> {
    const now = new Date();

    // Update expired cards using query builder (TypeORM doesn't support $lt in update)
    await this.loyaltyCardRepository
      .createQueryBuilder()
      .update(LoyaltyCard)
      .set({ status: LoyaltyCardStatus.EXPIRED })
      .where('organizationId = :organizationId', { organizationId })
      .andWhere('status = :status', { status: LoyaltyCardStatus.ACTIVE })
      .andWhere('expiresAt IS NOT NULL')
      .andWhere('expiresAt < :now', { now })
      .execute();

    // Update used up prepaid cards
    await this.loyaltyCardRepository
      .createQueryBuilder()
      .update(LoyaltyCard)
      .set({ status: LoyaltyCardStatus.EXPIRED })
      .where('organizationId = :organizationId', { organizationId })
      .andWhere('status = :status', { status: LoyaltyCardStatus.ACTIVE })
      .andWhere('remainingCredits = 0')
      .andWhere('remainingCredits IS NOT NULL')
      .andWhere(
        'programId IN (SELECT id FROM loyalty_programs WHERE program_type = :type AND organization_id = :organizationId)',
        {
          type: ProgramType.PREPAID_PACKAGE,
          organizationId,
        },
      )
      .execute();
  }

  async getCardTransactions(cardId: string, user: JwtPayload): Promise<LoyaltyTransaction[]> {
    const card = await this.findOneCard(cardId, user);

    return this.loyaltyTransactionRepository.find({
      where: { loyaltyCardId: card.id, organizationId: card.organizationId },
      relations: ['workOrder', 'invoice', 'customer', 'vehicle'],
      order: { createdAt: 'DESC' },
    });
  }

  async getCustomerTransactions(customerId: string, user: JwtPayload): Promise<LoyaltyTransaction[]> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    // Verify customer belongs to the same organization
    const customer = await this.customerRepository.findOne({
      where: { id: customerId, organizationId },
    });

    if (!customer) {
      throw new NotFoundException(
        `Customer with ID "${customerId}" not found in your organization`,
      );
    }

    // Get all cards for this customer
    const customerCards = await this.loyaltyCardRepository.find({
      where: { customerId, organizationId },
      select: ['id'],
    });

    if (customerCards.length === 0) {
      return [];
    }

    const cardIds = customerCards.map((card) => card.id);

    return this.loyaltyTransactionRepository.find({
      where: { loyaltyCardId: In(cardIds), organizationId },
      relations: ['workOrder', 'invoice', 'customer', 'vehicle', 'loyaltyCard', 'program'],
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async sellCard(sellCardDto: any, user: JwtPayload): Promise<{
    card: LoyaltyCard;
    invoice?: Invoice;
    transaction: LoyaltyTransaction;
  }> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    // Validate program
    const program = await this.loyaltyProgramRepository.findOne({
      where: { id: sellCardDto.programId, organizationId },
      relations: ['organization'],
    });

    if (!program) {
      throw new NotFoundException(
        `Loyalty program with ID "${sellCardDto.programId}" not found`,
      );
    }

    if (!program.isActive) {
      throw new BadRequestException('Cannot sell card for an inactive program');
    }

    // Only create invoice for prepaid packages
    if (program.programType !== ProgramType.PREPAID_PACKAGE) {
      throw new BadRequestException('Only prepaid packages can be sold with invoice');
    }

    // Validate customer
    const customer = await this.customerRepository.findOne({
      where: { id: sellCardDto.customerId, organizationId },
    });

    if (!customer) {
      throw new NotFoundException(
        `Customer with ID "${sellCardDto.customerId}" not found`,
      );
    }

    // Validate vehicle if provided
    if (sellCardDto.vehicleId) {
      const vehicle = await this.vehicleRepository.findOne({
        where: { id: sellCardDto.vehicleId, customerId: sellCardDto.customerId },
      });

      if (!vehicle) {
        throw new NotFoundException(
          `Vehicle with ID "${sellCardDto.vehicleId}" not found for this customer`,
        );
      }
    }

    // Check maxCardsPerCustomer
    if (program.maxCardsPerCustomer) {
      const existingCardsCount = await this.loyaltyCardRepository.count({
        where: {
          programId: program.id,
          customerId: sellCardDto.customerId,
          status: LoyaltyCardStatus.ACTIVE,
        },
      });

      if (existingCardsCount >= program.maxCardsPerCustomer) {
        throw new BadRequestException(
          `Maximum ${program.maxCardsPerCustomer} card(s) allowed per customer for this program`,
        );
      }
    }

    // Calculate expiration date
    let expiresAt: Date | null = null;
    if (program.validTo) {
      expiresAt = new Date(program.validTo);
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Create loyalty card
      const card = this.loyaltyCardRepository.create({
        organizationId,
        programId: program.id,
        customerId: sellCardDto.customerId,
        vehicleId: sellCardDto.vehicleId || null,
        currentVisits: 0,
        remainingCredits: program.totalCredits,
        totalUsed: 0,
        status: LoyaltyCardStatus.ACTIVE,
        startedAt: new Date(),
        expiresAt,
        notes: sellCardDto.notes || `Purchased for ${sellCardDto.purchasePrice}`,
      });

      const savedCard = await queryRunner.manager.save(LoyaltyCard, card);

      // Create invoice for prepaid package (requires work order)
      let invoice: Invoice | undefined = undefined;
      if (program.programType === ProgramType.PREPAID_PACKAGE && sellCardDto.purchasePrice > 0) {
        // Get or create a default vehicle for the customer
        let vehicleId = sellCardDto.vehicleId;
        if (!vehicleId) {
          // Get first active vehicle for customer, or create a placeholder
          const vehicles = await this.vehicleRepository.find({
            where: { customerId: sellCardDto.customerId, isActive: true },
            take: 1,
          });
          
          if (vehicles.length > 0) {
            vehicleId = vehicles[0].id;
          } else {
            // Create a placeholder vehicle for loyalty card sale
            const placeholderVehicle = this.vehicleRepository.create({
              customerId: sellCardDto.customerId,
              make: 'N/A',
              model: 'N/A',
              year: null,
              plateNumber: null,
              vin: null,
              color: null,
              isActive: true,
            });
            const savedVehicle = await queryRunner.manager.save(placeholderVehicle);
            vehicleId = savedVehicle.id;
          }
        }

        // Create a temporary work order for the sale
        const workOrderNumber = await this.generateWorkOrderNumberForLoyalty(organizationId);
        const workOrder = queryRunner.manager.create(WorkOrder, {
          workOrderNumber,
          customerId: sellCardDto.customerId,
          vehicleId,
          organizationId,
          status: WorkOrderStatus.COMPLETED,
          notes: `Loyalty card sale: ${program.name}`,
          startedAt: new Date(),
          completedAt: new Date(),
          totalAmount: sellCardDto.purchasePrice,
          taxAmount: 0,
          grandTotal: sellCardDto.purchasePrice,
          loyaltyCardId: savedCard.id,
          isLoyaltyService: true,
        });

        const savedWorkOrder = await queryRunner.manager.save(WorkOrder, workOrder);

        // Create invoice
        const invoiceNumber = await this.generateInvoiceNumberForLoyalty(organizationId);
        const taxPercentage = program.organization?.taxPercentage || 0;
        const subtotal = sellCardDto.purchasePrice;
        const taxAmount = (subtotal * taxPercentage) / 100;
        const total = subtotal + taxAmount;

        invoice = queryRunner.manager.create(Invoice, {
          invoiceNumber,
          workOrderId: savedWorkOrder.id,
          customerId: sellCardDto.customerId,
          organizationId,
          subtotal,
          taxAmount,
          total,
          paidAmount: total, // Mark as paid immediately
          dueAmount: 0,
          status: InvoiceStatus.PAID,
          loyaltyCardId: savedCard.id,
          loyaltyDiscountAmount: 0,
        });

        const savedInvoice = await queryRunner.manager.save(Invoice, invoice);

        // Get or create a service for loyalty card sale
        let serviceId: string;
        const existingServices = await this.serviceRepository.find({
          where: { 
            organizationId,
            name: program.name,
            isActive: true,
          },
          take: 1,
        });

        if (existingServices.length > 0) {
          serviceId = existingServices[0].id;
        } else {
          // Get first service group for the organization
          const serviceGroups = await this.serviceGroupRepository.find({
            where: { organizationId, isActive: true },
            take: 1,
          });

          if (serviceGroups.length === 0) {
            throw new BadRequestException(
              'No service group found. Please create a service group first.',
            );
          }
          
          const serviceGroup = serviceGroups[0];

          // Create a temporary service for loyalty card sale
          const tempService = this.serviceRepository.create({
            organizationId,
            groupId: serviceGroup.id,
            name: program.name,
            nameAr: program.nameAr || program.name,
            basePrice: subtotal,
            suvPrice: subtotal,
            truckPrice: subtotal,
            motorcyclePrice: subtotal,
            isActive: true,
            estimatedMinutes: 0,
            taxPercent: taxPercentage,
          });
          const savedService = await queryRunner.manager.save(Service, tempService);
          serviceId = savedService.id;
        }

        // Create work order item
        const workOrderItem = queryRunner.manager.create(WorkOrderItem, {
          workOrderId: savedWorkOrder.id,
          serviceId,
          serviceName: program.name,
          price: subtotal,
          taxPercent: taxPercentage,
          quantity: 1,
          vehicleTypePriceUsed: 'sedan',
        });

        const savedWorkOrderItem = await queryRunner.manager.save(WorkOrderItem, workOrderItem);

        // Create invoice item
        const invoiceItem = queryRunner.manager.create(InvoiceItem, {
          invoice: savedInvoice,
          workOrderItem: savedWorkOrderItem,
          workOrderItemId: savedWorkOrderItem.id,
          serviceName: program.name,
          price: subtotal,
          taxPercent: taxPercentage,
          itemType: InvoiceItemType.SERVICE,
          quantity: 1,
          costPrice: 0,
          inventoryItemId: null,
        });

        await queryRunner.manager.save(InvoiceItem, invoiceItem);

        // Post accounting entry
        try {
          await this.accountsService.postInvoiceEntry(
            savedInvoice.id,
            [
              {
                id: invoiceItem.id,
                itemType: InvoiceItemType.SERVICE,
                price: subtotal,
                taxPercent: taxPercentage,
                quantity: 1,
                costPrice: 0,
                inventoryItemId: null,
              },
            ],
            subtotal,
            taxAmount,
            total,
            organizationId,
          );
        } catch (error) {
          console.error('Failed to post accounting entry for loyalty card invoice:', error);
          // Don't fail the transaction if accounting fails
        }

        invoice = savedInvoice;
      }

      // Record purchase transaction
      const transaction = await this.recordTransaction(
        organizationId,
        savedCard,
        TransactionType.EARN,
        program.programType === ProgramType.PREPAID_PACKAGE ? (program.totalCredits || 0) : 0,
        false,
        null,
        invoice?.id || null,
        `Card purchased for ${sellCardDto.purchasePrice}`,
      );

      await queryRunner.commitTransaction();

      return {
        card: savedCard,
        invoice,
        transaction,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private async generateInvoiceNumberForLoyalty(organizationId: string): Promise<string> {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const datePrefix = `${year}${month}${day}`;
    const prefix = `INV-${datePrefix}-`;

    const allInvoices = await this.invoiceRepository.find({
      where: { organizationId },
      select: ['invoiceNumber'],
    });

    let maxIncrement = 0;
    allInvoices.forEach((invoice) => {
      if (invoice.invoiceNumber.startsWith(prefix)) {
        const suffix = invoice.invoiceNumber.replace(prefix, '');
        const increment = parseInt(suffix, 10);
        if (!isNaN(increment) && increment > maxIncrement) {
          maxIncrement = increment;
        }
      }
    });

    const nextIncrement = String(maxIncrement + 1).padStart(4, '0');
    return `${prefix}${nextIncrement}`;
  }

  private async generateWorkOrderNumberForLoyalty(organizationId: string): Promise<string> {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const datePrefix = `${year}${month}${day}`;
    const prefix = `WO-${datePrefix}-`;

    const allOrders = await this.workOrderRepository.find({
      where: { organizationId },
      select: ['workOrderNumber'],
    });

    let maxIncrement = 0;
    allOrders.forEach((order) => {
      if (order.workOrderNumber.startsWith(prefix)) {
        const suffix = order.workOrderNumber.replace(prefix, '');
        const increment = parseInt(suffix, 10);
        if (!isNaN(increment) && increment > maxIncrement) {
          maxIncrement = increment;
        }
      }
    });

    const nextIncrement = String(maxIncrement + 1).padStart(4, '0');
    return `${prefix}${nextIncrement}`;
  }

  // Transactions

  private async recordTransaction(
    organizationId: string,
    card: LoyaltyCard,
    transactionType: TransactionType,
    units: number,
    isFreeWash: boolean,
    workOrderId: string | null,
    invoiceId: string | null,
    description: string | null,
  ): Promise<LoyaltyTransaction> {
    const transaction = this.loyaltyTransactionRepository.create({
      organizationId,
      loyaltyCardId: card.id,
      programId: card.programId,
      customerId: card.customerId,
      vehicleId: card.vehicleId,
      workOrderId,
      invoiceId,
      type: transactionType,
      units,
      isFreeWash,
      description,
    });

    return this.loyaltyTransactionRepository.save(transaction);
  }

  // Validate card eligibility for use
  async validateCard(cardId: string, user: JwtPayload): Promise<{
    valid: boolean;
    error?: string;
    card?: LoyaltyCard;
    program?: LoyaltyProgram;
  }> {
    const card = await this.findOneCard(cardId, user);
    const program = await this.findOneProgram(card.programId, user);

    // Check if card is active
    if (card.status !== LoyaltyCardStatus.ACTIVE) {
      return { valid: false, error: `Card is ${card.status}`, card, program };
    }

    // Check expiration
    if (card.expiresAt && new Date(card.expiresAt) < new Date()) {
      // Auto-update status
      card.status = LoyaltyCardStatus.EXPIRED;
      await this.loyaltyCardRepository.save(card);
      return { valid: false, error: 'Card has expired', card, program };
    }

    // Check program type specific validations
    if (program.programType === ProgramType.PREPAID_PACKAGE) {
      if (!card.remainingCredits || card.remainingCredits <= 0) {
        return { valid: false, error: 'No services remaining', card, program };
      }
    } else if (program.programType === ProgramType.PUNCH_CARD) {
      // Punch cards are always valid (they earn stamps)
      return { valid: true, card, program };
    }

    return { valid: true, card, program };
  }

  private isServiceEligible(
    serviceId: string,
    serviceGroupId: string | null,
    vehicleType: string,
    program: LoyaltyProgram,
  ): boolean {
    // Check vehicle type
    if (
      program.applicableVehicleType !== VehicleType.ANY &&
      program.applicableVehicleType !== vehicleType
    ) {
      return false;
    }

    // Check service/service group
    if (program.applicableServiceId && program.applicableServiceId !== serviceId) {
      return false;
    }

    if (program.applicableServiceGroupId) {
      if (!serviceGroupId || program.applicableServiceGroupId !== serviceGroupId) {
        return false;
      }
    }

    return true;
  }

  private async findEligibleCards(
    customerId: string,
    vehicleId: string | null,
    organizationId: string,
    workOrderItems: WorkOrderItem[],
    vehicleType: string,
  ): Promise<{ card: LoyaltyCard; program: LoyaltyProgram; applicableItems: WorkOrderItem[] }[]> {
    const now = new Date();

    // Find active cards for customer (and optionally vehicle)
    const whereCondition: any = {
      customerId,
      organizationId,
      status: LoyaltyCardStatus.ACTIVE,
    };

    // Find cards for this customer (either vehicle-specific or general)
    const cards = await this.loyaltyCardRepository.find({
      where: [
        { ...whereCondition, vehicleId: vehicleId || null },
        { ...whereCondition, vehicleId: null }, // General cards (no vehicle specified)
      ],
      relations: ['program'],
    });

    const eligibleCards: {
      card: LoyaltyCard;
      program: LoyaltyProgram;
      applicableItems: WorkOrderItem[];
    }[] = [];

    for (const card of cards) {
      const program = card.program;

      // Check program is active
      if (!program.isActive) continue;

      // Check program dates
      if (program.validFrom && new Date(program.validFrom) > now) continue;
      if (program.validTo && new Date(program.validTo) < now) continue;

      // Check card expiration
      if (card.expiresAt && new Date(card.expiresAt) < now) continue;

      // Find applicable work order items
      const applicableItems: WorkOrderItem[] = [];

      for (const item of workOrderItems) {
        // Get service details with group
        const service = await this.serviceRepository.findOne({
          where: { id: item.serviceId },
          relations: ['group'],
        });

        if (!service) continue;

        if (this.isServiceEligible(item.serviceId, service.groupId, vehicleType, program)) {
          applicableItems.push(item);
        }
      }

      if (applicableItems.length > 0) {
        eligibleCards.push({ card, program, applicableItems });
      }
    }

    return eligibleCards;
  }

  async applyLoyaltyForWorkOrder(
    workOrderId: string,
    user: JwtPayload,
  ): Promise<{
    workOrder: WorkOrder;
    appliedCards: string[];
    appliedTransactions: string[];
  }> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    // Load work order with all relations
    const workOrder = await this.workOrderRepository.findOne({
      where: { id: workOrderId, organizationId },
      relations: ['customer', 'vehicle', 'items'],
    });

    if (!workOrder) {
      throw new NotFoundException(`Work order with ID "${workOrderId}" not found`);
    }

    // Load work order items with service details
    const workOrderItems = await this.workOrderItemRepository.find({
      where: { workOrderId: workOrder.id },
      relations: ['service'],
    });

    if (workOrderItems.length === 0) {
      return { workOrder, appliedCards: [], appliedTransactions: [] };
    }

    // Store original prices before modification
    const originalPrices = new Map<string, number>();
    for (const item of workOrderItems) {
      originalPrices.set(item.id, Number(item.price));
    }

    // Determine vehicle type from work order item's vehicleTypePriceUsed (most common)
    // Default to 'sedan' if not available
    const vehicleType =
      workOrderItems[0]?.vehicleTypePriceUsed || 'sedan';

    // Find eligible loyalty cards
    const eligibleCards = await this.findEligibleCards(
      workOrder.customerId,
      workOrder.vehicleId,
      organizationId,
      workOrderItems,
      vehicleType,
    );

    if (eligibleCards.length === 0) {
      return { workOrder, appliedCards: [], appliedTransactions: [] };
    }

    const appliedCards: string[] = [];
    const appliedTransactions: string[] = [];
    const itemsMadeFree: Set<string> = new Set(); // Track items that were made free

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      for (const { card, program, applicableItems } of eligibleCards) {
        if (program.programType === ProgramType.PREPAID_PACKAGE) {
          // Prepaid package: consume credits, make items free
          for (const item of applicableItems) {
            if (card.remainingCredits && card.remainingCredits > 0) {
              // Consume 1 credit
              card.remainingCredits -= 1;
              card.totalUsed += 1;

              // Set price to 0
              await queryRunner.manager.update(
                WorkOrderItem,
                { id: item.id },
                { price: 0 },
              );
              itemsMadeFree.add(item.id);

              // If invoice exists, also update invoice item price
              const invoice = await queryRunner.manager.findOne(Invoice, {
                where: { workOrderId: workOrder.id, organizationId },
              });

              if (invoice) {
                // Find invoice item by work order item id
                const invoiceItem = await queryRunner.manager.findOne(InvoiceItem, {
                  where: { workOrderItemId: item.id, invoiceId: invoice.id },
                });

                if (invoiceItem) {
                  await queryRunner.manager.update(
                    InvoiceItem,
                    { id: invoiceItem.id },
                    { price: 0 },
                  );
                }
              }

              // Record transaction
              const transaction = await this.recordTransaction(
                organizationId,
                card,
                TransactionType.REDEEM,
                1,
                true,
                workOrder.id,
                invoice?.id || null,
                `Free wash from prepaid package`,
              );

              appliedTransactions.push(transaction.id);

              if (!appliedCards.includes(card.id)) {
                appliedCards.push(card.id);
              }

              // Stop if no more credits
              if (card.remainingCredits === 0) {
                break;
              }
            }
          }
        } else if (program.programType === ProgramType.PUNCH_CARD) {
          // Punch card: earn visits, redeem when threshold reached
          let nextItemIndex = 0;

          for (const item of applicableItems) {
            // Earn 1 visit
            card.currentVisits += 1;

            await this.recordTransaction(
              organizationId,
              card,
              TransactionType.EARN,
              1,
              false,
              workOrder.id,
              null,
              `Earned visit (${card.currentVisits}/${program.requiredVisits})`,
            );

            // Check if threshold reached
            if (card.currentVisits >= (program.requiredVisits || 0)) {
              // Find next applicable item (could be current or next)
              const nextItem = applicableItems[nextItemIndex + 1] || item;

              if (nextItem) {
                // Make next item free
                await queryRunner.manager.update(
                  WorkOrderItem,
                  { id: nextItem.id },
                  { price: 0 },
                );
                itemsMadeFree.add(nextItem.id);

                // If invoice exists, also update invoice item price
                const invoice = await queryRunner.manager.findOne(Invoice, {
                  where: { workOrderId: workOrder.id, organizationId },
                });

                if (invoice) {
                  // Find invoice item by work order item id
                  const invoiceItem = await queryRunner.manager.findOne(InvoiceItem, {
                    where: { workOrderItemId: nextItem.id, invoiceId: invoice.id },
                  });

                  if (invoiceItem) {
                    await queryRunner.manager.update(
                      InvoiceItem,
                      { id: invoiceItem.id },
                      { price: 0 },
                    );
                  }
                }

                // Record redemption
                const freeVisits = program.freeVisits || 1;
                card.currentVisits = Math.max(0, card.currentVisits - (program.requiredVisits || 0));
                card.totalUsed += freeVisits;

                const transaction = await this.recordTransaction(
                  organizationId,
                  card,
                  TransactionType.REDEEM,
                  freeVisits,
                  true,
                  workOrder.id,
                  invoice?.id || null,
                  `Free wash from punch card (${freeVisits} visit(s))`,
                );

                appliedTransactions.push(transaction.id);

                if (!appliedCards.includes(card.id)) {
                  appliedCards.push(card.id);
                }
              }
            }

            nextItemIndex++;
          }
        }

        // Update card status if needed (auto-status update)
        const now = new Date();
        
        // Check if prepaid package is used up
        if (card.remainingCredits === 0 && program.programType === ProgramType.PREPAID_PACKAGE) {
          card.status = LoyaltyCardStatus.EXPIRED; // Mark as used up
        }

        // Check expiration
        if (card.expiresAt && new Date(card.expiresAt) < now) {
          card.status = LoyaltyCardStatus.EXPIRED;
        }

        // Save updated card
        await queryRunner.manager.save(card);
      }

      // Auto-update all card statuses for this organization (expired cards)
      await this.updateCardStatuses(organizationId);

      // Calculate total discount amount from items that were made free
      let totalDiscount = 0;
      
      // Reload items after transaction to get updated prices
      const updatedItemsAfterTransaction = await queryRunner.manager.find(WorkOrderItem, {
        where: { workOrderId: workOrder.id },
      });

      // Calculate discount from items that were made free
      for (const item of updatedItemsAfterTransaction) {
        if (itemsMadeFree.has(item.id)) {
          const originalPrice = originalPrices.get(item.id) || 0;
          totalDiscount += originalPrice;
        }
      }

      // Update work order loyalty fields
      if (appliedCards.length > 0) {
        workOrder.loyaltyCardId = appliedCards[0]; // Use first applied card
        workOrder.isLoyaltyService = true;
        workOrder.loyaltyDiscountAmount = parseFloat(totalDiscount.toFixed(2));
      }

      // Recalculate work order totals
      await queryRunner.commitTransaction();

      // Reload work order with updated items
      const updatedItems = await this.workOrderItemRepository.find({
        where: { workOrderId: workOrder.id },
      });

      // Recalculate totals
      let totalAmount = 0;
      let totalTaxAmount = 0;

      updatedItems.forEach((item) => {
        const itemPrice = Number(item.price);
        const taxPercent = Number(item.taxPercent);
        const itemTax = (itemPrice * taxPercent) / 100;

        totalAmount += itemPrice;
        totalTaxAmount += itemTax;
      });

      workOrder.totalAmount = parseFloat(totalAmount.toFixed(2));
      workOrder.taxAmount = parseFloat(totalTaxAmount.toFixed(2));
      workOrder.grandTotal = parseFloat((totalAmount + totalTaxAmount).toFixed(2));

      await this.workOrderRepository.save(workOrder);

      // If invoice exists, recalculate it too
      const invoice = await this.invoiceRepository.findOne({
        where: { workOrderId: workOrder.id, organizationId },
        relations: ['items'],
      });

      if (invoice && invoice.items) {
        // Recalculate invoice totals from invoice items
        const invoiceTotal = invoice.items.reduce(
          (sum, item) => sum + Number((item as any).price),
          0,
        );
        const invoiceTax = invoice.items.reduce(
          (sum, item) =>
            sum + Number((item as any).price) * (Number((item as any).taxPercent) / 100),
          0,
        );

        invoice.subtotal = parseFloat(invoiceTotal.toFixed(2));
        invoice.taxAmount = parseFloat(invoiceTax.toFixed(2));
        invoice.total = parseFloat((invoiceTotal + invoiceTax).toFixed(2));
        invoice.dueAmount = invoice.total - invoice.paidAmount;

        // Update invoice loyalty fields
        if (appliedCards.length > 0) {
          invoice.loyaltyCardId = appliedCards[0];
          invoice.loyaltyDiscountAmount = parseFloat(totalDiscount.toFixed(2));
        }

        await this.invoiceRepository.save(invoice);
      }

      // Reload work order with all relations
      const updatedWorkOrder = await this.workOrderRepository.findOne({
        where: { id: workOrder.id },
        relations: ['customer', 'vehicle', 'items', 'items.service'],
      });

      return {
        workOrder: updatedWorkOrder || workOrder,
        appliedCards,
        appliedTransactions,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

