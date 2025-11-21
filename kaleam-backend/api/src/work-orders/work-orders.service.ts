import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkOrder, WorkOrderStatus } from './entities/work-order.entity';
import { WorkOrderItem } from './entities/work-order-item.entity';
import { WorkOrderHistory } from './entities/work-order-history.entity';
import { Customer } from '../customers/entities/customer.entity';
import { Vehicle } from '../customers/entities/vehicle.entity';
import { Service } from '../services/entities/service.entity';
import { CreateWorkOrderDto } from './dto/create-work-order.dto';
import { UpdateWorkOrderDto } from './dto/update-work-order.dto';
import { AddServiceDto, VehicleType } from './dto/add-service.dto';

@Injectable()
export class WorkOrdersService {
  constructor(
    @InjectRepository(WorkOrder)
    private workOrderRepository: Repository<WorkOrder>,
    @InjectRepository(WorkOrderItem)
    private workOrderItemRepository: Repository<WorkOrderItem>,
    @InjectRepository(WorkOrderHistory)
    private workOrderHistoryRepository: Repository<WorkOrderHistory>,
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    @InjectRepository(Vehicle)
    private vehicleRepository: Repository<Vehicle>,
    @InjectRepository(Service)
    private serviceRepository: Repository<Service>,
  ) {}

  private async generateWorkOrderNumber(organizationId: string): Promise<string> {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const datePrefix = `${year}${month}${day}`;
    const prefix = `WO-${datePrefix}-`;

    // Find all work orders for this organization
    const allOrders = await this.workOrderRepository.find({
      where: { organizationId },
      select: ['workOrderNumber'],
    });

    // Extract increment numbers and find max for today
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

  private async validateCustomerAndVehicle(
    customerId: string,
    vehicleId: string,
    organizationId: string,
  ): Promise<{ customer: Customer; vehicle: Vehicle }> {
    const customer = await this.customerRepository.findOne({
      where: { id: customerId, organizationId },
    });

    if (!customer) {
      throw new NotFoundException(
        `Customer with ID "${customerId}" not found in your organization`,
      );
    }

    const vehicle = await this.vehicleRepository.findOne({
      where: { id: vehicleId, customerId },
    });

    if (!vehicle) {
      throw new NotFoundException(
        `Vehicle with ID "${vehicleId}" not found for customer "${customerId}"`,
      );
    }

    return { customer, vehicle };
  }

  private getServicePrice(service: Service, vehicleType: VehicleType): number {
    switch (vehicleType) {
      case VehicleType.SUV:
        return service.suvPrice ? Number(service.suvPrice) : Number(service.basePrice);
      case VehicleType.TRUCK:
        return service.truckPrice ? Number(service.truckPrice) : Number(service.basePrice);
      case VehicleType.MOTORCYCLE:
        return service.motorcyclePrice
          ? Number(service.motorcyclePrice)
          : Number(service.basePrice);
      case VehicleType.SEDAN:
      default:
        return Number(service.basePrice);
    }
  }

  private async calculateTotals(workOrder: WorkOrder): Promise<void> {
    const items = await this.workOrderItemRepository.find({
      where: { workOrderId: workOrder.id },
    });

    let totalAmount = 0;
    let totalTaxAmount = 0;

    items.forEach((item) => {
      const itemPrice = Number(item.price);
      const taxPercent = Number(item.taxPercent);
      const itemTax = (itemPrice * taxPercent) / 100;

      totalAmount += itemPrice;
      totalTaxAmount += itemTax;
    });

    workOrder.totalAmount = totalAmount;
    workOrder.taxAmount = totalTaxAmount;
    workOrder.grandTotal = totalAmount + totalTaxAmount;

    await this.workOrderRepository.save(workOrder);
  }

  private validateStatusTransition(
    currentStatus: WorkOrderStatus,
    newStatus: WorkOrderStatus,
  ): void {
    const allowedTransitions: Record<WorkOrderStatus, WorkOrderStatus[]> = {
      [WorkOrderStatus.PENDING]: [
        WorkOrderStatus.IN_PROGRESS,
        WorkOrderStatus.CANCELLED,
      ],
      [WorkOrderStatus.IN_PROGRESS]: [
        WorkOrderStatus.COMPLETED,
        WorkOrderStatus.CANCELLED,
      ],
      [WorkOrderStatus.COMPLETED]: [],
      [WorkOrderStatus.CANCELLED]: [],
    };

    if (!allowedTransitions[currentStatus].includes(newStatus)) {
      throw new BadRequestException(
        `Cannot transition from "${currentStatus}" to "${newStatus}"`,
      );
    }
  }

  async createWorkOrder(
    createWorkOrderDto: CreateWorkOrderDto,
    organizationId: string,
  ): Promise<WorkOrder> {
    const { customer, vehicle } = await this.validateCustomerAndVehicle(
      createWorkOrderDto.customerId,
      createWorkOrderDto.vehicleId,
      organizationId,
    );

    const workOrderNumber = await this.generateWorkOrderNumber(organizationId);

    const workOrder = this.workOrderRepository.create({
      workOrderNumber,
      customerId: customer.id,
      vehicleId: vehicle.id,
      organizationId,
      description: createWorkOrderDto.description,
      notes: createWorkOrderDto.notes,
      status: WorkOrderStatus.PENDING,
    });

    return this.workOrderRepository.save(workOrder);
  }

  async findAll(organizationId: string): Promise<WorkOrder[]> {
    return this.workOrderRepository.find({
      where: { organizationId },
      relations: ['customer', 'vehicle', 'organization', 'items', 'items.service'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, organizationId: string): Promise<WorkOrder> {
    const workOrder = await this.workOrderRepository.findOne({
      where: { id, organizationId },
      relations: ['customer', 'vehicle', 'organization', 'items', 'items.service'],
    });

    if (!workOrder) {
      throw new NotFoundException(`Work order with ID "${id}" not found`);
    }

    return workOrder;
  }

  async updateWorkOrder(
    id: string,
    updateWorkOrderDto: UpdateWorkOrderDto,
    organizationId: string,
    changedBy?: string | null,
  ): Promise<WorkOrder> {
    const workOrder = await this.findOne(id, organizationId);

    if (workOrder.status === WorkOrderStatus.COMPLETED) {
      throw new BadRequestException('Cannot update a completed work order');
    }

    if (workOrder.status === WorkOrderStatus.CANCELLED) {
      throw new BadRequestException('Cannot update a cancelled work order');
    }

    // Log changes for notes
    if (updateWorkOrderDto.notes !== undefined && updateWorkOrderDto.notes !== workOrder.notes) {
      await this.logChange(
        id,
        organizationId,
        'notes',
        workOrder.notes,
        updateWorkOrderDto.notes,
        changedBy,
      );
    }

    // Log changes for technician
    if (updateWorkOrderDto.technicianId !== undefined && updateWorkOrderDto.technicianId !== workOrder.technicianId) {
      await this.logChange(
        id,
        organizationId,
        'technician',
        workOrder.technicianId,
        updateWorkOrderDto.technicianId,
        changedBy,
      );
    }

    Object.assign(workOrder, updateWorkOrderDto);
    return this.workOrderRepository.save(workOrder);
  }

  async addServiceToWorkOrder(
    workOrderId: string,
    addServiceDto: AddServiceDto,
    organizationId: string,
    changedBy?: string | null,
  ): Promise<WorkOrderItem> {
    const workOrder = await this.findOne(workOrderId, organizationId);

    if (workOrder.status === WorkOrderStatus.COMPLETED) {
      throw new BadRequestException('Cannot add services to a completed work order');
    }

    if (workOrder.status === WorkOrderStatus.CANCELLED) {
      throw new BadRequestException('Cannot add services to a cancelled work order');
    }

    const service = await this.serviceRepository.findOne({
      where: { id: addServiceDto.serviceId, organizationId },
    });

    if (!service) {
      throw new NotFoundException(
        `Service with ID "${addServiceDto.serviceId}" not found`,
      );
    }

    if (!service.isActive) {
      throw new BadRequestException('Cannot add an inactive service');
    }

    const price = this.getServicePrice(service, addServiceDto.vehicleType);
    const vehicleTypePriceUsed = addServiceDto.vehicleType;

    const item = this.workOrderItemRepository.create({
      workOrder: workOrder,
      service: service,
      serviceName: service.name,
      vehicleTypePriceUsed,
      price,
      taxPercent: Number(service.taxPercent),
    });

    const savedItem = await this.workOrderItemRepository.save(item);
    
    // Reload work order with items to recalculate
    const updatedWorkOrder = await this.workOrderRepository.findOne({
      where: { id: workOrder.id },
      relations: ['items'],
    });
    
    if (updatedWorkOrder) {
      await this.calculateTotals(updatedWorkOrder);
    }

    // Log service addition
    await this.logChange(
      workOrderId,
      organizationId,
      'service_added',
      null,
      service.name,
      changedBy,
    );

    return savedItem;
  }

  async changeStatus(
    id: string,
    newStatus: WorkOrderStatus,
    organizationId: string,
    changedBy?: string | null,
  ): Promise<WorkOrder> {
    const workOrder = await this.findOne(id, organizationId);
    const oldStatus = workOrder.status;
    this.validateStatusTransition(workOrder.status, newStatus);
    workOrder.status = newStatus;

    // Set startedAt when status changes to in_progress for the first time
    if (newStatus === WorkOrderStatus.IN_PROGRESS && !workOrder.startedAt) {
      workOrder.startedAt = new Date();
    }

    // Calculate and save actual duration when completing
    if (newStatus === WorkOrderStatus.COMPLETED && workOrder.startedAt) {
      workOrder.completedAt = new Date();
      const startTime = new Date(workOrder.startedAt);
      const endTime = new Date(workOrder.completedAt);
      const diffMs = endTime.getTime() - startTime.getTime();
      workOrder.actualDurationMinutes = Math.floor(diffMs / 60000); // Convert to minutes
    }

    const savedWorkOrder = await this.workOrderRepository.save(workOrder);

    // Log status change
    await this.logChange(
      id,
      organizationId,
      'status',
      oldStatus,
      newStatus,
      changedBy,
    );

    // If work order is completed, apply loyalty (if loyalty service is available)
    if (newStatus === WorkOrderStatus.COMPLETED) {
      try {
        // Note: This requires LoyaltyService to be injected, which may cause circular dependency
        // The loyalty can also be applied manually via the endpoint
        // or through the InvoicesService when creating an invoice
      } catch (error) {
        // Silently fail if loyalty service is not available
        console.warn('Loyalty service not available or failed:', error);
      }
    }

    return savedWorkOrder;
  }

  async softDelete(id: string, organizationId: string): Promise<void> {
    const workOrder = await this.findOne(id, organizationId);
    if (workOrder.status === WorkOrderStatus.IN_PROGRESS) {
      throw new BadRequestException(
        'Cannot delete a work order that is in progress. Please cancel it first.',
      );
    }
    // Soft delete by setting status to cancelled
    workOrder.status = WorkOrderStatus.CANCELLED;
    await this.workOrderRepository.save(workOrder);
  }

  /**
   * Log a change to work order history
   */
  async logChange(
    workOrderId: string,
    organizationId: string,
    fieldChanged: string,
    oldValue: string | null,
    newValue: string | null,
    changedBy?: string | null,
  ): Promise<WorkOrderHistory> {
    const history = this.workOrderHistoryRepository.create({
      workOrderId,
      organizationId,
      fieldChanged,
      oldValue,
      newValue,
      changedBy: changedBy || null,
    });

    return this.workOrderHistoryRepository.save(history);
  }

  /**
   * Get work order history
   */
  async getHistory(workOrderId: string, organizationId: string): Promise<WorkOrderHistory[]> {
    // Verify work order belongs to organization
    await this.findOne(workOrderId, organizationId);

    return this.workOrderHistoryRepository.find({
      where: { workOrderId, organizationId },
      relations: ['changedByUser'],
      order: { createdAt: 'DESC' },
    });
  }
}

