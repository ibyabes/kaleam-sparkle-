import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import { CreateJournalEntryDto } from './dto/create-journal-entry.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ReferenceType } from './entities/journal-entry.entity';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
    role: string;
    organizationId: string | null;
  };
}

@Controller('accounts')
@UseGuards(JwtAuthGuard)
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  @Post()
  createAccount(@Body() createAccountDto: CreateAccountDto, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.accountsService.createAccount(createAccountDto, organizationId);
  }

  @Post('initialize')
  initializeDefaultAccounts(@Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.accountsService.initializeDefaultAccounts(organizationId);
  }

  @Get()
  findAllAccounts(@Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.accountsService.findAllAccounts(organizationId);
  }

  @Get(':id/balance')
  getAccountBalance(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
    @Query('asOfDate') asOfDate?: string,
  ) {
    const organizationId = this.getOrganizationId(req);
    const date = asOfDate ? new Date(asOfDate) : undefined;
    return this.accountsService.getAccountBalance(id, organizationId, date);
  }

  @Get(':id')
  findOneAccount(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.accountsService.findOneAccount(id, organizationId);
  }

  @Patch(':id')
  updateAccount(
    @Param('id') id: string,
    @Body() updateAccountDto: UpdateAccountDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.accountsService.updateAccount(id, updateAccountDto, organizationId);
  }

  @Post('ensure-vat-payable')
  async ensureVATPayableForAll(@Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    // Ensure VAT Payable for current organization
    await this.accountsService.ensureVATPayableAccount(organizationId);
    return { message: 'VAT Payable account ensured for your organization' };
  }
}

@Controller('journal')
@UseGuards(JwtAuthGuard)
export class JournalController {
  constructor(private readonly accountsService: AccountsService) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  @Post()
  createJournalEntry(
    @Body() createJournalEntryDto: CreateJournalEntryDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.accountsService.createJournalEntry(createJournalEntryDto, organizationId);
  }

  @Get()
  findAllJournalEntries(
    @Request() req: AuthenticatedRequest,
    @Query('referenceType') referenceType?: ReferenceType,
    @Query('referenceId') referenceId?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.accountsService.findAllJournalEntries(organizationId, {
      referenceType,
      referenceId,
      dateFrom,
      dateTo,
    });
  }
}

@Controller('ledger')
@UseGuards(JwtAuthGuard)
export class LedgerController {
  constructor(private readonly accountsService: AccountsService) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  @Get(':accountId')
  getLedgerForAccount(
    @Param('accountId') accountId: string,
    @Request() req: AuthenticatedRequest,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.accountsService.getLedgerForAccount(accountId, organizationId, {
      dateFrom,
      dateTo,
    });
  }
}

