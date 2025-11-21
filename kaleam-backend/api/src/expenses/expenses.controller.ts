import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { ExpensesService } from './expenses.service';
import { CreateExpenseCategoryDto } from './dto/create-expense-category.dto';
import { UpdateExpenseCategoryDto } from './dto/update-expense-category.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovalStatus } from './entities/expense.entity';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
    role: string;
    organizationId: string | null;
  };
}

@Controller('expense-categories')
@UseGuards(JwtAuthGuard)
export class ExpenseCategoriesController {
  constructor(private readonly expensesService: ExpensesService) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  @Post()
  create(@Body() createCategoryDto: CreateExpenseCategoryDto, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.expensesService.createCategory(createCategoryDto, organizationId);
  }

  @Get()
  findAll(@Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.expensesService.findAllCategories(organizationId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateExpenseCategoryDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.expensesService.updateCategory(id, updateCategoryDto, organizationId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.expensesService.removeCategory(id, organizationId);
  }
}

@Controller('expenses')
@UseGuards(JwtAuthGuard)
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  private getUser(req: AuthenticatedRequest) {
    return req.user;
  }

  @Post()
  create(@Body() createExpenseDto: CreateExpenseDto, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.expensesService.createExpense(createExpenseDto, user);
  }

  @Get()
  findAll(
    @Request() req: AuthenticatedRequest,
    @Query('categoryId') categoryId?: string,
    @Query('approvalStatus') approvalStatus?: ApprovalStatus,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    const user = this.getUser(req);
    return this.expensesService.findAllExpenses(user, {
      categoryId,
      approvalStatus,
      dateFrom,
      dateTo,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.expensesService.findOneExpense(id, user);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateExpenseDto: UpdateExpenseDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const user = this.getUser(req);
    return this.expensesService.updateExpense(id, updateExpenseDto, user);
  }

  @Post(':id/approve')
  approve(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.expensesService.approveExpense(id, user);
  }

  @Post(':id/reject')
  reject(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.expensesService.rejectExpense(id, user);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.expensesService.removeExpense(id, user);
  }
}

