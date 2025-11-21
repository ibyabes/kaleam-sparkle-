import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invoice, InvoiceStatus } from './entities/invoice.entity';
import { InvoiceItem, InvoiceItemType } from './entities/invoice-item.entity';
import { WorkOrder, WorkOrderStatus } from '../work-orders/entities/work-order.entity';
import { WorkOrderItem } from '../work-orders/entities/work-order-item.entity';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { AccountsService } from '../accounts/accounts.service';
import { ReferenceType } from '../accounts/entities/journal-entry.entity';
import { InventoryItemsService } from '../inventory/services/inventory-items.service';
import { WarehouseStock } from '../inventory/entities/warehouse-stock.entity';
import { StockMovement, StockMovementType, StockMovementStatus } from '../inventory/entities/stock-movement.entity';
import { StockMovementItem } from '../inventory/entities/stock-movement-item.entity';

@Injectable()
export class InvoicesService {
  constructor(
    @InjectRepository(Invoice)
    private invoiceRepository: Repository<Invoice>,
    @InjectRepository(InvoiceItem)
    private invoiceItemRepository: Repository<InvoiceItem>,
    @InjectRepository(WorkOrder)
    private workOrderRepository: Repository<WorkOrder>,
    @InjectRepository(WorkOrderItem)
    private workOrderItemRepository: Repository<WorkOrderItem>,
    @InjectRepository(WarehouseStock)
    private warehouseStockRepository: Repository<WarehouseStock>,
    @InjectRepository(StockMovement)
    private stockMovementRepository: Repository<StockMovement>,
    @InjectRepository(StockMovementItem)
    private stockMovementItemRepository: Repository<StockMovementItem>,
    @Inject(forwardRef(() => AccountsService))
    private accountsService: AccountsService,
    private inventoryItemsService: InventoryItemsService,
  ) {}

  private async generateStockMovementNumber(organizationId: string): Promise<string> {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const datePrefix = `${year}${month}${day}`;
    const prefix = `MOV-${datePrefix}-`;

    const allMovements = await this.stockMovementRepository.find({
      where: { organizationId },
      select: ['movementNumber'],
    });

    let maxIncrement = 0;
    allMovements.forEach((movement) => {
      if (movement.movementNumber.startsWith(prefix)) {
        const suffix = movement.movementNumber.replace(prefix, '');
        const increment = parseInt(suffix, 10);
        if (!isNaN(increment) && increment > maxIncrement) {
          maxIncrement = increment;
        }
      }
    });

    const nextIncrement = String(maxIncrement + 1).padStart(4, '0');
    return `${prefix}${nextIncrement}`;
  }

  private async generateInvoiceNumber(organizationId: string): Promise<string> {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const datePrefix = `${year}${month}${day}`;
    const prefix = `INV-${datePrefix}-`;

    // Find all invoices for this organization
    const allInvoices = await this.invoiceRepository.find({
      where: { organizationId },
      select: ['invoiceNumber'],
    });

    // Extract increment numbers and find max for today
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

  private validateStatusTransition(
    currentStatus: InvoiceStatus,
    newStatus: InvoiceStatus,
  ): void {
    // Final states cannot be changed
    if (currentStatus === InvoiceStatus.PAID || currentStatus === InvoiceStatus.CANCELLED) {
      throw new BadRequestException(
        `Cannot change status of a ${currentStatus} invoice`,
      );
    }

    const allowedTransitions: Record<InvoiceStatus, InvoiceStatus[]> = {
      [InvoiceStatus.PENDING]: [
        InvoiceStatus.PARTIAL,
        InvoiceStatus.PAID,
        InvoiceStatus.CANCELLED,
      ],
      [InvoiceStatus.PARTIAL]: [InvoiceStatus.PAID],
      [InvoiceStatus.PAID]: [],
      [InvoiceStatus.CANCELLED]: [],
    };

    if (!allowedTransitions[currentStatus]?.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot transition from "${currentStatus}" to "${newStatus}"`,
      );
    }
  }

  async createInvoice(
    createInvoiceDto: CreateInvoiceDto,
    organizationId: string,
  ): Promise<Invoice> {
    // Find and validate work order
    const workOrder = await this.workOrderRepository.findOne({
      where: { id: createInvoiceDto.workOrderId, organizationId },
      relations: ['customer', 'items'],
    });

    if (!workOrder) {
      throw new NotFoundException(
        `Work order with ID "${createInvoiceDto.workOrderId}" not found in your organization`,
      );
    }

    // Ensure work order is completed
    if (workOrder.status !== WorkOrderStatus.COMPLETED) {
      throw new BadRequestException(
        `Cannot create invoice for work order with status "${workOrder.status}". Work order must be completed.`,
      );
    }

    // Prevent duplicate invoices for the same work order
    const existingInvoice = await this.invoiceRepository.findOne({
      where: { workOrderId: workOrder.id, organizationId },
    });

    if (existingInvoice) {
      throw new BadRequestException(
        `An invoice already exists for work order "${workOrder.workOrderNumber}"`,
      );
    }

    // Generate invoice number
    const invoiceNumber = await this.generateInvoiceNumber(organizationId);

    // Copy totals from work order
    const subtotal = Number(workOrder.totalAmount);
    const taxAmount = Number(workOrder.taxAmount);
    const total = Number(workOrder.grandTotal);

    // Create invoice
    const invoice = this.invoiceRepository.create({
      invoiceNumber,
      workOrderId: workOrder.id,
      customerId: workOrder.customerId,
      organizationId,
      subtotal,
      taxAmount,
      total,
      paidAmount: 0,
      dueAmount: total,
      status: InvoiceStatus.PENDING,
    });

    const savedInvoice = await this.invoiceRepository.save(invoice);

    // Clone all work order items as invoice items
    const workOrderItems = await this.workOrderItemRepository.find({
      where: { workOrderId: workOrder.id },
      relations: ['service'],
    });

    const invoiceItemsToCreate: InvoiceItem[] = [];
    const inventoryItemsToProcess: Array<{
      invoiceItem: InvoiceItem;
      inventoryItemId: string;
      quantity: number;
      costPrice: number;
    }> = [];

    for (const woItem of workOrderItems) {
      // For now, all work order items are services
      // In the future, this could be determined by checking if service.isService === false
      // or by checking if there's an inventory_item_id in work_order_items
      const itemType = InvoiceItemType.SERVICE; // Default to service
      const quantity = 1; // Default quantity for services

      const invoiceItem = this.invoiceItemRepository.create({
        invoice: savedInvoice,
        workOrderItem: woItem,
        workOrderItemId: woItem.id,
        serviceName: woItem.serviceName,
        price: Number(woItem.price),
        taxPercent: Number(woItem.taxPercent),
        itemType,
        quantity,
        costPrice: 0, // Services don't have cost
        inventoryItemId: null,
      });

      invoiceItemsToCreate.push(invoiceItem);
    }

    const savedInvoiceItems = await this.invoiceItemRepository.save(invoiceItemsToCreate);

    // Process inventory items: reduce stock and create stock movements
    const inventoryInvoiceItems = savedInvoiceItems.filter(
      (item) => item.itemType === InvoiceItemType.INVENTORY && item.inventoryItemId,
    );

    for (const invoiceItem of inventoryInvoiceItems) {
      if (!invoiceItem.inventoryItemId) continue;

      try {
        // Get inventory item with cost price
        const inventoryItem = await this.inventoryItemsService.findOne(
          invoiceItem.inventoryItemId,
          organizationId,
        );

        // Update cost price in invoice item if not already set
        if (invoiceItem.costPrice === 0 && inventoryItem.costPrice) {
          invoiceItem.costPrice = Number(inventoryItem.costPrice);
          await this.invoiceItemRepository.save(invoiceItem);
        }

        // Find warehouse stock for this item (use first warehouse if multiple)
        const warehouseStocks = await this.warehouseStockRepository.find({
          where: { itemId: invoiceItem.inventoryItemId },
          relations: ['warehouse'],
        });

        if (warehouseStocks.length === 0) {
          throw new BadRequestException(
            `No warehouse stock found for inventory item ${inventoryItem.name}`,
          );
        }

        // Use the first warehouse (in future, this could be configurable)
        const warehouseStock = warehouseStocks[0];
        const quantityToReduce = Number(invoiceItem.quantity);

        // Check available stock
        if (warehouseStock.quantityAvailable < quantityToReduce) {
          throw new BadRequestException(
            `Insufficient stock for ${inventoryItem.name}. Available: ${warehouseStock.quantityAvailable}, Required: ${quantityToReduce}`,
          );
        }

        // Reduce stock
        warehouseStock.quantityOnHand = Number(warehouseStock.quantityOnHand) - quantityToReduce;
        warehouseStock.quantityAvailable =
          Number(warehouseStock.quantityAvailable) - quantityToReduce;
        warehouseStock.lastMovementDate = new Date();
        await this.warehouseStockRepository.save(warehouseStock);

        // Create stock movement entry for the sale
        try {
          const movementNumber = await this.generateStockMovementNumber(organizationId);
          const costPrice = Number(invoiceItem.costPrice || inventoryItem.costPrice || 0);

          const stockMovement = this.stockMovementRepository.create({
            movementNumber,
            organizationId,
            type: StockMovementType.ISSUE,
            status: StockMovementStatus.POSTED,
            warehouseId: warehouseStock.warehouseId,
            movementDate: new Date(),
            reference: `Invoice ${savedInvoice.invoiceNumber}`,
            workOrderId: workOrder.id,
            createdById: workOrder.technicianId || organizationId, // Fallback to orgId if no technician
            approvedById: workOrder.technicianId || organizationId,
            approvedAt: new Date(),
            notes: `Sale via Invoice ${savedInvoice.invoiceNumber}`,
          });

          const savedMovement = await this.stockMovementRepository.save(stockMovement);

          // Create stock movement item
          const movementItem = this.stockMovementItemRepository.create({
            movementId: savedMovement.id,
            itemId: invoiceItem.inventoryItemId,
            quantity: quantityToReduce,
            unitCost: costPrice,
            totalCost: costPrice * quantityToReduce,
            notes: `Invoice item ${invoiceItem.id}`,
          });

          await this.stockMovementItemRepository.save(movementItem);
        } catch (error) {
          console.error('Failed to create stock movement for invoice:', error);
          // Don't fail invoice creation if stock movement creation fails
          // Stock has already been reduced, so the movement is just for audit trail
        }
      } catch (error) {
        console.error(
          `Failed to process inventory item ${invoiceItem.inventoryItemId} for invoice:`,
          error,
        );
        throw error; // Fail invoice creation if inventory processing fails
      }
    }

    // Post accounting entries with full IFRS & VAT compliance
    try {
      await this.accountsService.postInvoiceEntry(
        savedInvoice.id,
        savedInvoiceItems.map((item) => ({
          id: item.id,
          itemType: item.itemType,
          price: Number(item.price),
          taxPercent: Number(item.taxPercent),
          quantity: Number(item.quantity),
          costPrice: Number(item.costPrice),
          inventoryItemId: item.inventoryItemId,
        })),
        subtotal,
        taxAmount,
        total,
        organizationId,
      );
    } catch (error) {
      // Log error but don't fail invoice creation if accounting fails
      console.error('Failed to post accounting entry for invoice:', error);
      throw error; // Re-throw to ensure invoice creation fails if accounting fails
    }

    // Apply loyalty if loyalty service is available (optional, can also be done manually)
    // Note: This requires LoyaltyService to be injected, which may cause circular dependency
    // Loyalty can be applied manually via POST /loyalty/work-orders/:id/apply

    // Reload invoice with relations
    return this.findOne(savedInvoice.id, organizationId);
  }

  async findAll(organizationId: string): Promise<Invoice[]> {
    return this.invoiceRepository.find({
      where: { organizationId },
      relations: ['workOrder', 'customer', 'organization', 'items'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, organizationId: string): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findOne({
      where: { id, organizationId },
      relations: ['workOrder', 'customer', 'organization', 'items', 'items.workOrderItem'],
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID "${id}" not found`);
    }

    return invoice;
  }

  async updateInvoice(
    id: string,
    updateInvoiceDto: UpdateInvoiceDto,
    organizationId: string,
  ): Promise<Invoice> {
    const invoice = await this.findOne(id, organizationId);

    // Validate status transition if status is being updated
    if (updateInvoiceDto.status && updateInvoiceDto.status !== invoice.status) {
      this.validateStatusTransition(invoice.status, updateInvoiceDto.status);
    }

    // Prevent updates to final states
    if (invoice.status === InvoiceStatus.PAID || invoice.status === InvoiceStatus.CANCELLED) {
      throw new BadRequestException(
        `Cannot update a ${invoice.status} invoice`,
      );
    }

    Object.assign(invoice, updateInvoiceDto);
    return this.invoiceRepository.save(invoice);
  }

  async changeStatus(
    id: string,
    newStatus: InvoiceStatus,
    organizationId: string,
  ): Promise<Invoice> {
    const invoice = await this.findOne(id, organizationId);
    this.validateStatusTransition(invoice.status, newStatus);
    invoice.status = newStatus;
    return this.invoiceRepository.save(invoice);
  }

  async softDelete(id: string, organizationId: string): Promise<void> {
    const invoice = await this.findOne(id, organizationId);

    if (invoice.status === InvoiceStatus.PAID) {
      throw new BadRequestException(
        'Cannot delete a paid invoice. Please cancel it first if needed.',
      );
    }

    // Soft delete by setting status to cancelled
    invoice.status = InvoiceStatus.CANCELLED;
    await this.invoiceRepository.save(invoice);

    // Reverse accounting entry
    try {
      await this.accountsService.reverseJournalEntry(
        ReferenceType.INVOICE,
        invoice.id,
        organizationId,
      );
    } catch (error) {
      // Log error but don't fail cancellation if accounting reversal fails
      console.error('Failed to reverse accounting entry for invoice:', error);
    }
  }
}
