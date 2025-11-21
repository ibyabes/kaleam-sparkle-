import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment, PaymentMethod } from './entities/payment.entity';
import { Invoice, InvoiceStatus } from '../invoices/entities/invoice.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { AccountsService } from '../accounts/accounts.service';
import { ReferenceType } from '../accounts/entities/journal-entry.entity';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private paymentRepository: Repository<Payment>,
    @InjectRepository(Invoice)
    private invoiceRepository: Repository<Invoice>,
    @Inject(forwardRef(() => AccountsService))
    private accountsService: AccountsService,
  ) {}

  private async calculateCurrentPaid(invoiceId: string): Promise<number> {
    const payments = await this.paymentRepository.find({
      where: { invoiceId, isReversed: false },
      select: ['amount'],
    });

    return payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
  }

  private updateInvoiceStatus(invoice: Invoice, newPaid: number): void {
    if (newPaid === 0) {
      invoice.status = InvoiceStatus.PENDING;
    } else if (newPaid > 0 && newPaid < Number(invoice.total)) {
      invoice.status = InvoiceStatus.PARTIAL;
    } else if (newPaid === Number(invoice.total)) {
      invoice.status = InvoiceStatus.PAID;
    }
  }

  async create(
    createPaymentDto: CreatePaymentDto,
    user: JwtPayload,
  ): Promise<{ payment: Payment; invoice: Invoice }> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    // Load invoice and validate organization
    const invoice = await this.invoiceRepository.findOne({
      where: { id: createPaymentDto.invoiceId, organizationId },
    });

    if (!invoice) {
      throw new NotFoundException(
        `Invoice with ID "${createPaymentDto.invoiceId}" not found in your organization`,
      );
    }

    // Validate invoice status
    if (invoice.status === InvoiceStatus.CANCELLED) {
      throw new BadRequestException('Cannot create payment for a cancelled invoice');
    }

    if (invoice.status === InvoiceStatus.PAID) {
      throw new BadRequestException('Cannot create payment for a fully paid invoice');
    }

    // Calculate current total paid
    const currentPaid = await this.calculateCurrentPaid(invoice.id);
    const newAmount = Number(createPaymentDto.amount);
    const invoiceTotal = Number(invoice.total);

    // Check for overpayment
    if (currentPaid + newAmount > invoiceTotal) {
      throw new BadRequestException(
        `Payment amount would exceed invoice total. Current paid: $${currentPaid.toFixed(2)}, Invoice total: $${invoiceTotal.toFixed(2)}, Attempted payment: $${newAmount.toFixed(2)}`,
      );
    }

    // Create payment
    const payment = this.paymentRepository.create({
      invoiceId: invoice.id,
      organizationId,
      amount: newAmount,
      method: createPaymentDto.method,
      referenceNumber: createPaymentDto.referenceNumber || null,
      paymentDate: createPaymentDto.paymentDate ? new Date(createPaymentDto.paymentDate) : new Date(),
      notes: createPaymentDto.notes || null,
      isReversed: false,
    });

    const savedPayment = await this.paymentRepository.save(payment);

    // Recalculate invoice paid/due amounts and status
    const newPaid = currentPaid + newAmount;
    const newDue = invoiceTotal - newPaid;

    invoice.paidAmount = parseFloat(newPaid.toFixed(2));
    invoice.dueAmount = parseFloat(newDue.toFixed(2));
    this.updateInvoiceStatus(invoice, newPaid);

    await this.invoiceRepository.save(invoice);

    // Post accounting entry (debit Cash/Bank, credit AR)
    try {
      await this.accountsService.postPaymentEntry(
        savedPayment.id,
        invoice.id,
        newAmount,
        createPaymentDto.method,
        organizationId,
      );
    } catch (error) {
      // Log error but don't fail payment creation if accounting fails
      console.error('Failed to post accounting entry for payment:', error);
    }

    // Reload payment with relations
    const paymentWithRelations = await this.paymentRepository.findOne({
      where: { id: savedPayment.id },
      relations: ['invoice', 'organization'],
    });

    return {
      payment: paymentWithRelations!,
      invoice,
    };
  }

  async findAll(
    user: JwtPayload,
    filters?: {
      invoiceId?: string;
      method?: PaymentMethod;
      dateFrom?: string;
      dateTo?: string;
    },
  ): Promise<Payment[]> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    const queryBuilder = this.paymentRepository
      .createQueryBuilder('payment')
      .where('payment.organizationId = :organizationId', { organizationId })
      .leftJoinAndSelect('payment.invoice', 'invoice')
      .leftJoinAndSelect('payment.organization', 'organization')
      .orderBy('payment.createdAt', 'DESC');

    if (filters?.invoiceId) {
      queryBuilder.andWhere('payment.invoiceId = :invoiceId', {
        invoiceId: filters.invoiceId,
      });
    }

    if (filters?.method) {
      queryBuilder.andWhere('payment.method = :method', { method: filters.method });
    }

    if (filters?.dateFrom) {
      queryBuilder.andWhere('payment.paymentDate >= :dateFrom', {
        dateFrom: filters.dateFrom,
      });
    }

    if (filters?.dateTo) {
      queryBuilder.andWhere('payment.paymentDate <= :dateTo', {
        dateTo: filters.dateTo,
      });
    }

    return queryBuilder.getMany();
  }

  async findOne(id: string, user: JwtPayload): Promise<Payment> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    const payment = await this.paymentRepository.findOne({
      where: { id, organizationId },
      relations: ['invoice', 'organization'],
    });

    if (!payment) {
      throw new NotFoundException(`Payment with ID "${id}" not found`);
    }

    return payment;
  }

  async update(
    id: string,
    updatePaymentDto: UpdatePaymentDto,
    user: JwtPayload,
  ): Promise<Payment> {
    const payment = await this.findOne(id, user);

    // Only allow updating notes and referenceNumber
    if (updatePaymentDto.referenceNumber !== undefined) {
      payment.referenceNumber = updatePaymentDto.referenceNumber;
    }

    if (updatePaymentDto.notes !== undefined) {
      payment.notes = updatePaymentDto.notes;
    }

    return this.paymentRepository.save(payment);
  }

  async remove(id: string, user: JwtPayload): Promise<{ payment: Payment; invoice: Invoice }> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    // Load payment with invoice
    const payment = await this.paymentRepository.findOne({
      where: { id, organizationId },
      relations: ['invoice'],
    });

    if (!payment) {
      throw new NotFoundException(`Payment with ID "${id}" not found`);
    }

    if (payment.isReversed) {
      throw new BadRequestException('Payment has already been reversed');
    }

    // Mark payment as reversed
    payment.isReversed = true;
    await this.paymentRepository.save(payment);

    // Recalculate invoice paid/due amounts
    const newPaid = await this.calculateCurrentPaid(payment.invoiceId);
    const invoiceTotal = Number(payment.invoice.total);

    payment.invoice.paidAmount = parseFloat(newPaid.toFixed(2));
    payment.invoice.dueAmount = parseFloat((invoiceTotal - newPaid).toFixed(2));
    this.updateInvoiceStatus(payment.invoice, newPaid);

    await this.invoiceRepository.save(payment.invoice);

    // Reverse accounting entry
    try {
      await this.accountsService.reverseJournalEntry(
        ReferenceType.PAYMENT,
        payment.id,
        organizationId,
      );
    } catch (error) {
      // Log error but don't fail reversal if accounting reversal fails
      console.error('Failed to reverse accounting entry for payment:', error);
    }

    return {
      payment,
      invoice: payment.invoice,
    };
  }

  async findByInvoice(invoiceId: string, user: JwtPayload): Promise<Payment[]> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    // Validate invoice belongs to organization
    const invoice = await this.invoiceRepository.findOne({
      where: { id: invoiceId, organizationId },
    });

    if (!invoice) {
      throw new NotFoundException(
        `Invoice with ID "${invoiceId}" not found in your organization`,
      );
    }

    return this.paymentRepository.find({
      where: { invoiceId, organizationId },
      relations: ['invoice', 'organization'],
      order: { createdAt: 'DESC' },
    });
  }
}

