import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In } from 'typeorm';
import { Customer } from '../customers/entities/customer.entity';
import { Vehicle } from '../customers/entities/vehicle.entity';
import { WorkOrder, WorkOrderStatus } from '../work-orders/entities/work-order.entity';
import { Invoice, InvoiceStatus } from '../invoices/entities/invoice.entity';
import { Payment, PaymentMethod } from '../payments/entities/payment.entity';
import { Expense, ApprovalStatus } from '../expenses/entities/expense.entity';
import { User, UserRole } from '../auth/entities/user.entity';

export interface DashboardStats {
  customerCount: number;
  vehicleCount: number;
  workOrderCount: number;
  invoiceCount: number;
  todayRevenue: number;
  activeJobs: number;
  pendingInvoices: number;
}

export interface FinancialStats {
  totalReceived: number;
  cash: number;
  card: number;
  bank: number;
}

export interface ProfitStats {
  sales: number;
  expenses: number;
  profit: number;
}

export interface WorkOrderStats {
  waiting: number;
  inProgress: number;
  completed: number;
  pending: number;
}

export interface TechnicianStat {
  id: string;
  name: string;
  avatar_url: string | null;
  completedOrders: number;
  inProgressOrders: number;
  pendingOrders: number;
  waitingOrders: number;
  totalOrders: number;
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    @InjectRepository(Vehicle)
    private vehicleRepository: Repository<Vehicle>,
    @InjectRepository(WorkOrder)
    private workOrderRepository: Repository<WorkOrder>,
    @InjectRepository(Invoice)
    private invoiceRepository: Repository<Invoice>,
    @InjectRepository(Payment)
    private paymentRepository: Repository<Payment>,
    @InjectRepository(Expense)
    private expenseRepository: Repository<Expense>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async getStats(organizationId: string): Promise<DashboardStats> {
    // Count customers
    const customerCount = await this.customerRepository.count({
      where: { organizationId, isActive: true },
    });

    // Count vehicles
    const customers = await this.customerRepository.find({
      where: { organizationId, isActive: true },
      select: ['id'],
    });
    const customerIds = customers.map((c) => c.id);
    const vehicleCount = customerIds.length > 0 
      ? await this.vehicleRepository.count({
          where: { customerId: In(customerIds), isActive: true },
        })
      : 0;

    // Count work orders
    const workOrderCount = await this.workOrderRepository.count({
      where: { organizationId },
    });

    // Count invoices
    const invoiceCount = await this.invoiceRepository.count({
      where: { organizationId },
    });

    // Today's date
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Today's revenue (from paid invoices created today)
    const todayInvoices = await this.invoiceRepository.find({
      where: {
        organizationId,
        status: InvoiceStatus.PAID,
        createdAt: Between(today, tomorrow),
      },
      select: ['total'],
    });
    const todayRevenue = todayInvoices.reduce((sum, inv) => sum + Number(inv.total || 0), 0);

    // Active jobs (in_progress)
    const activeJobs = await this.workOrderRepository.count({
      where: { organizationId, status: WorkOrderStatus.IN_PROGRESS },
    });

    // Pending invoices
    const pendingInvoices = await this.invoiceRepository.count({
      where: { organizationId, status: InvoiceStatus.PENDING },
    });

    return {
      customerCount,
      vehicleCount,
      workOrderCount,
      invoiceCount,
      todayRevenue,
      activeJobs,
      pendingInvoices,
    };
  }

  async getFinancialStats(
    organizationId: string,
    from?: Date,
    to?: Date,
  ): Promise<FinancialStats> {
    const where: any = {
      organizationId,
      isReversed: false,
    };

    if (from && to) {
      where.paymentDate = Between(from, to);
    }

    const payments = await this.paymentRepository.find({
      where,
      select: ['amount', 'method'],
    });

    let cash = 0;
    let card = 0;
    let bank = 0;

    payments.forEach((payment) => {
      const amount = Number(payment.amount || 0);
      if (payment.method === PaymentMethod.CASH) {
        cash += amount;
      } else if (payment.method === PaymentMethod.CARD) {
        card += amount;
      } else if (
        payment.method === PaymentMethod.BANK_TRANSFER ||
        payment.method === PaymentMethod.WALLET
      ) {
        bank += amount;
      }
    });

    return {
      totalReceived: cash + card + bank,
      cash,
      card,
      bank,
    };
  }

  async getProfitStats(
    organizationId: string,
    from?: Date,
    to?: Date,
  ): Promise<ProfitStats> {
    // Sales (from payments)
    const paymentWhere: any = {
      organizationId,
      isReversed: false,
    };

    if (from && to) {
      paymentWhere.paymentDate = Between(from, to);
    }

    const payments = await this.paymentRepository.find({
      where: paymentWhere,
      select: ['amount'],
    });

    const sales = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

    // Expenses (approved)
    const expenseWhere: any = {
      organizationId,
      approvalStatus: ApprovalStatus.APPROVED,
    };

    if (from && to) {
      expenseWhere.expenseDate = Between(from, to);
    }

    const expenses = await this.expenseRepository.find({
      where: expenseWhere,
      select: ['amount'],
    });

    const expensesTotal = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

    return {
      sales,
      expenses: expensesTotal,
      profit: sales - expensesTotal,
    };
  }

  async getWorkOrderStats(
    organizationId: string,
    from?: Date,
    to?: Date,
  ): Promise<WorkOrderStats> {
    const where: any = { organizationId };

    if (from && to) {
      where.createdAt = Between(from, to);
    }

    const workOrders = await this.workOrderRepository.find({
      where,
      select: ['status'],
    });

    let waiting = 0;
    let inProgress = 0;
    let completed = 0;
    let pending = 0;

    workOrders.forEach((wo) => {
      if (wo.status === WorkOrderStatus.PENDING) {
        waiting++;
        pending++;
      } else if (wo.status === WorkOrderStatus.IN_PROGRESS) {
        inProgress++;
      } else if (wo.status === WorkOrderStatus.COMPLETED) {
        completed++;
      }
    });

    return {
      waiting,
      inProgress,
      completed,
      pending,
    };
  }

  async getTechnicianStats(
    organizationId: string,
    from?: Date,
    to?: Date,
  ): Promise<TechnicianStat[]> {
    // Get technicians (users with TECHNICIAN role)
    const technicians = await this.userRepository.find({
      where: { organizationId, roleEnum: UserRole.TECHNICIAN, isActive: true },
      select: ['id', 'fullName'],
    });

    if (technicians.length === 0) {
      return [];
    }

    const technicianIds = technicians.map((t) => t.id);

    // Get work orders for date range
    const workOrderWhere: any = {
      organizationId,
      technicianId: In(technicianIds),
    };

    if (from && to) {
      workOrderWhere.createdAt = Between(from, to);
    }

    const workOrders = await this.workOrderRepository.find({
      where: workOrderWhere,
      select: ['status', 'technicianId'],
      relations: ['technician'],
    });

    // Map stats per technician
    const techMap = new Map<string, TechnicianStat>();

    technicians.forEach((tech) => {
      techMap.set(tech.id, {
        id: tech.id,
        name: tech.fullName,
        avatar_url: null, // TODO: Add avatar_url to User entity if needed
        completedOrders: 0,
        inProgressOrders: 0,
        pendingOrders: 0,
        waitingOrders: 0,
        totalOrders: 0,
      });
    });

    // Count orders per technician
    workOrders.forEach((wo) => {
      if (!wo.technicianId) return;

      const stat = techMap.get(wo.technicianId);
      if (!stat) return;

      stat.totalOrders++;
      if (wo.status === WorkOrderStatus.PENDING) {
        stat.pendingOrders++;
        stat.waitingOrders++;
      } else if (wo.status === WorkOrderStatus.IN_PROGRESS) {
        stat.inProgressOrders++;
      } else if (wo.status === WorkOrderStatus.COMPLETED) {
        stat.completedOrders++;
      }
    });

    return Array.from(techMap.values()).sort((a, b) => b.totalOrders - a.totalOrders);
  }
}

