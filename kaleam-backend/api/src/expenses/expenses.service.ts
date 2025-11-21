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
import { Expense, ApprovalStatus } from './entities/expense.entity';
import { ExpenseCategory } from './entities/expense-category.entity';
import { CreateExpenseCategoryDto } from './dto/create-expense-category.dto';
import { UpdateExpenseCategoryDto } from './dto/update-expense-category.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { UserRole } from '../auth/entities/user.entity';
import { AccountsService } from '../accounts/accounts.service';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense)
    private expenseRepository: Repository<Expense>,
    @InjectRepository(ExpenseCategory)
    private expenseCategoryRepository: Repository<ExpenseCategory>,
    @Inject(forwardRef(() => AccountsService))
    private accountsService: AccountsService,
  ) {}

  private isAdminOrManager(role: string): boolean {
    return role === UserRole.ADMIN || role === UserRole.MANAGER;
  }

  // Expense Categories

  async createCategory(
    createCategoryDto: CreateExpenseCategoryDto,
    organizationId: string,
  ): Promise<ExpenseCategory> {
    const category = this.expenseCategoryRepository.create({
      ...createCategoryDto,
      organizationId,
    });

    return this.expenseCategoryRepository.save(category);
  }

  async findAllCategories(organizationId: string): Promise<ExpenseCategory[]> {
    return this.expenseCategoryRepository.find({
      where: { organizationId },
      relations: ['organization'],
      order: { name: 'ASC' },
    });
  }

  async findOneCategory(id: string, organizationId: string): Promise<ExpenseCategory> {
    const category = await this.expenseCategoryRepository.findOne({
      where: { id, organizationId },
      relations: ['organization'],
    });

    if (!category) {
      throw new NotFoundException(`Expense category with ID "${id}" not found`);
    }

    return category;
  }

  async updateCategory(
    id: string,
    updateCategoryDto: UpdateExpenseCategoryDto,
    organizationId: string,
  ): Promise<ExpenseCategory> {
    const category = await this.findOneCategory(id, organizationId);
    Object.assign(category, updateCategoryDto);
    return this.expenseCategoryRepository.save(category);
  }

  async removeCategory(id: string, organizationId: string): Promise<void> {
    const category = await this.findOneCategory(id, organizationId);

    // Check if category has expenses
    const expenseCount = await this.expenseRepository.count({
      where: { categoryId: id, organizationId },
    });

    if (expenseCount > 0) {
      throw new BadRequestException(
        `Cannot delete category with ${expenseCount} associated expense(s). Please deactivate it instead.`,
      );
    }

    await this.expenseCategoryRepository.remove(category);
  }

  // Expenses

  async createExpense(
    createExpenseDto: CreateExpenseDto,
    user: JwtPayload,
  ): Promise<Expense> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    // Validate category
    const category = await this.expenseCategoryRepository.findOne({
      where: { id: createExpenseDto.categoryId, organizationId },
    });

    if (!category) {
      throw new NotFoundException(
        `Expense category with ID "${createExpenseDto.categoryId}" not found`,
      );
    }

    if (!category.isActive) {
      throw new BadRequestException('Cannot create expense for an inactive category');
    }

    const expense = this.expenseRepository.create({
      organizationId,
      categoryId: createExpenseDto.categoryId,
      amount: createExpenseDto.amount,
      description: createExpenseDto.description || null,
      paymentMethod: createExpenseDto.paymentMethod,
      expenseDate: createExpenseDto.expenseDate
        ? new Date(createExpenseDto.expenseDate)
        : new Date(),
      referenceNumber: createExpenseDto.referenceNumber || null,
      receiptUrls: createExpenseDto.receiptUrls || null,
      createdByUserId: user.userId,
      approvalStatus: ApprovalStatus.PENDING,
      approvedByUserId: null,
    });

    return this.expenseRepository.save(expense);
  }

  async findAllExpenses(
    user: JwtPayload,
    filters?: {
      categoryId?: string;
      approvalStatus?: ApprovalStatus;
      dateFrom?: string;
      dateTo?: string;
    },
  ): Promise<Expense[]> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    const queryBuilder = this.expenseRepository
      .createQueryBuilder('expense')
      .where('expense.organizationId = :organizationId', { organizationId })
      .leftJoinAndSelect('expense.category', 'category')
      .leftJoinAndSelect('expense.createdBy', 'createdBy')
      .leftJoinAndSelect('expense.approvedBy', 'approvedBy')
      .leftJoinAndSelect('expense.organization', 'organization')
      .orderBy('expense.createdAt', 'DESC');

    if (filters?.categoryId) {
      queryBuilder.andWhere('expense.categoryId = :categoryId', {
        categoryId: filters.categoryId,
      });
    }

    if (filters?.approvalStatus) {
      queryBuilder.andWhere('expense.approvalStatus = :approvalStatus', {
        approvalStatus: filters.approvalStatus,
      });
    }

    if (filters?.dateFrom) {
      queryBuilder.andWhere('expense.expenseDate >= :dateFrom', {
        dateFrom: filters.dateFrom,
      });
    }

    if (filters?.dateTo) {
      queryBuilder.andWhere('expense.expenseDate <= :dateTo', {
        dateTo: filters.dateTo,
      });
    }

    // Non-admin/manager users can only see their own expenses
    if (!this.isAdminOrManager(user.role)) {
      queryBuilder.andWhere('expense.createdByUserId = :userId', {
        userId: user.userId,
      });
    }

    return queryBuilder.getMany();
  }

  async findOneExpense(id: string, user: JwtPayload): Promise<Expense> {
    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    const expense = await this.expenseRepository.findOne({
      where: { id, organizationId },
      relations: ['category', 'createdBy', 'approvedBy', 'organization'],
    });

    if (!expense) {
      throw new NotFoundException(`Expense with ID "${id}" not found`);
    }

    // Non-admin/manager users can only view their own expenses
    if (!this.isAdminOrManager(user.role) && expense.createdByUserId !== user.userId) {
      throw new ForbiddenException('You can only view your own expenses');
    }

    return expense;
  }

  async updateExpense(
    id: string,
    updateExpenseDto: UpdateExpenseDto,
    user: JwtPayload,
  ): Promise<Expense> {
    const expense = await this.findOneExpense(id, user);

    if (expense.approvalStatus === ApprovalStatus.APPROVED) {
      throw new BadRequestException('Cannot update an approved expense');
    }

    if (expense.approvalStatus === ApprovalStatus.REJECTED) {
      throw new BadRequestException('Cannot update a rejected expense');
    }

    // Non-admin/manager users can only update their own expenses
    if (!this.isAdminOrManager(user.role) && expense.createdByUserId !== user.userId) {
      throw new ForbiddenException('You can only update your own expenses');
    }

    // Validate category if being updated
    if (updateExpenseDto.categoryId) {
      const category = await this.expenseCategoryRepository.findOne({
        where: { id: updateExpenseDto.categoryId, organizationId: expense.organizationId },
      });

      if (!category) {
        throw new NotFoundException(
          `Expense category with ID "${updateExpenseDto.categoryId}" not found`,
        );
      }

      if (!category.isActive) {
        throw new BadRequestException('Cannot use an inactive category');
      }
    }

    Object.assign(expense, updateExpenseDto);
    return this.expenseRepository.save(expense);
  }

  async approveExpense(id: string, user: JwtPayload): Promise<Expense> {
    if (!this.isAdminOrManager(user.role)) {
      throw new ForbiddenException('Only admins and managers can approve expenses');
    }

    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    const expense = await this.expenseRepository.findOne({
      where: { id, organizationId },
      relations: ['category'],
    });

    if (!expense) {
      throw new NotFoundException(`Expense with ID "${id}" not found`);
    }

    if (expense.approvalStatus === ApprovalStatus.APPROVED) {
      throw new BadRequestException('Expense is already approved');
    }

    if (expense.approvalStatus === ApprovalStatus.REJECTED) {
      throw new BadRequestException('Cannot approve a rejected expense');
    }

    // Update expense status
    expense.approvalStatus = ApprovalStatus.APPROVED;
    expense.approvedByUserId = user.userId;
    await this.expenseRepository.save(expense);

    // Post accounting entry
    try {
      await this.accountsService.postExpenseEntry(
        expense.id,
        expense.category.name,
        expense.category.accountCode,
        Number(expense.amount),
        expense.paymentMethod,
        organizationId,
      );
    } catch (error) {
      // Log error but don't fail approval if accounting fails
      console.error('Failed to post accounting entry for expense:', error);
      // Rollback approval status
      expense.approvalStatus = ApprovalStatus.PENDING;
      expense.approvedByUserId = null;
      await this.expenseRepository.save(expense);
      throw new BadRequestException(
        'Failed to post accounting entry. Please check account configuration.',
      );
    }

    // Reload with relations
    return this.findOneExpense(id, user);
  }

  async rejectExpense(id: string, user: JwtPayload): Promise<Expense> {
    if (!this.isAdminOrManager(user.role)) {
      throw new ForbiddenException('Only admins and managers can reject expenses');
    }

    const organizationId = user.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }

    const expense = await this.expenseRepository.findOne({
      where: { id, organizationId },
    });

    if (!expense) {
      throw new NotFoundException(`Expense with ID "${id}" not found`);
    }

    if (expense.approvalStatus === ApprovalStatus.APPROVED) {
      throw new BadRequestException('Cannot reject an approved expense');
    }

    if (expense.approvalStatus === ApprovalStatus.REJECTED) {
      throw new BadRequestException('Expense is already rejected');
    }

    expense.approvalStatus = ApprovalStatus.REJECTED;
    expense.approvedByUserId = user.userId;

    return this.expenseRepository.save(expense);
  }

  async removeExpense(id: string, user: JwtPayload): Promise<void> {
    const expense = await this.findOneExpense(id, user);

    if (expense.approvalStatus === ApprovalStatus.APPROVED) {
      throw new BadRequestException('Cannot delete an approved expense');
    }

    if (expense.approvalStatus !== ApprovalStatus.PENDING) {
      throw new BadRequestException('Can only delete pending expenses');
    }

    // Non-admin/manager users can only delete their own expenses
    if (!this.isAdminOrManager(user.role) && expense.createdByUserId !== user.userId) {
      throw new ForbiddenException('You can only delete your own expenses');
    }

    await this.expenseRepository.remove(expense);
  }
}

