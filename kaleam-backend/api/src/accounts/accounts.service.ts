import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Account, AccountType } from './entities/account.entity';
import { JournalEntry, ReferenceType } from './entities/journal-entry.entity';
import { LedgerEntry } from './entities/ledger-entry.entity';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import { CreateJournalEntryDto } from './dto/create-journal-entry.dto';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { Organization } from '../organizations/entities/organization.entity';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    @InjectRepository(JournalEntry)
    private journalEntryRepository: Repository<JournalEntry>,
    @InjectRepository(LedgerEntry)
    private ledgerEntryRepository: Repository<LedgerEntry>,
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
    private dataSource: DataSource,
  ) {}

  async createAccount(
    createAccountDto: CreateAccountDto,
    organizationId: string,
  ): Promise<Account> {
    // Check if code already exists in this organization
    const existingAccount = await this.accountRepository.findOne({
      where: { code: createAccountDto.code, organizationId },
    });

    if (existingAccount) {
      throw new BadRequestException(
        `Account with code "${createAccountDto.code}" already exists in this organization`,
      );
    }

    // Validate parent if provided
    if (createAccountDto.parentId) {
      const parent = await this.accountRepository.findOne({
        where: { id: createAccountDto.parentId, organizationId },
      });

      if (!parent) {
        throw new NotFoundException(
          `Parent account with ID "${createAccountDto.parentId}" not found`,
        );
      }
    }

    const account = this.accountRepository.create({
      code: createAccountDto.code,
      name: createAccountDto.name,
      nameAr: createAccountDto.nameAr || null,
      type: createAccountDto.type,
      organizationId,
      parentId: createAccountDto.parentId || undefined,
      isActive: createAccountDto.isActive !== undefined ? createAccountDto.isActive : true,
    });

    return this.accountRepository.save(account);
  }

  async findAllAccounts(organizationId: string): Promise<Account[]> {
    const accounts = await this.accountRepository.find({
      where: { organizationId },
      relations: ['parent', 'children', 'organization'],
      order: { code: 'ASC' },
    });
    return accounts;
  }

  async findOneAccount(id: string, organizationId: string): Promise<Account> {
    const account = await this.accountRepository.findOne({
      where: { id, organizationId },
      relations: ['parent', 'children', 'organization'],
    });

    if (!account) {
      throw new NotFoundException(`Account with ID "${id}" not found`);
    }

    return account;
  }

  async updateAccount(
    id: string,
    updateAccountDto: UpdateAccountDto,
    organizationId: string,
  ): Promise<Account> {
    const account = await this.findOneAccount(id, organizationId);

    // If updating code, check uniqueness
    if (updateAccountDto.code && updateAccountDto.code !== account.code) {
      const existingAccount = await this.accountRepository.findOne({
        where: { code: updateAccountDto.code, organizationId },
      });

      if (existingAccount) {
        throw new BadRequestException(
          `Account with code "${updateAccountDto.code}" already exists`,
        );
      }
    }

    // Validate parent if provided
    if (updateAccountDto.parentId !== undefined && updateAccountDto.parentId !== null) {
      if (updateAccountDto.parentId === account.id) {
        throw new BadRequestException('Account cannot be its own parent');
      }

      const parent = await this.accountRepository.findOne({
        where: { id: updateAccountDto.parentId, organizationId },
      });

      if (!parent) {
        throw new NotFoundException(
          `Parent account with ID "${updateAccountDto.parentId}" not found`,
        );
      }
    }

    Object.assign(account, updateAccountDto);
    return this.accountRepository.save(account);
  }

  async createJournalEntry(
    createJournalEntryDto: CreateJournalEntryDto,
    organizationId: string,
  ): Promise<JournalEntry> {
    // Validate that ledger entries are balanced
    let totalDebit = 0;
    let totalCredit = 0;

    for (const entry of createJournalEntryDto.ledgerEntries) {
      const debit = Number(entry.debit) || 0;
      const credit = Number(entry.credit) || 0;

      if (debit < 0 || credit < 0) {
        throw new BadRequestException('Debit and credit amounts must be non-negative');
      }

      if (debit > 0 && credit > 0) {
        throw new BadRequestException('An entry cannot have both debit and credit');
      }

      if (debit === 0 && credit === 0) {
        throw new BadRequestException('An entry must have either debit or credit');
      }

      totalDebit += debit;
      totalCredit += credit;
    }

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new BadRequestException(
        `Journal entry is not balanced. Total Debit: ${totalDebit.toFixed(2)}, Total Credit: ${totalCredit.toFixed(2)}`,
      );
    }

    // Validate all accounts belong to the organization
    for (const entry of createJournalEntryDto.ledgerEntries) {
      const account = await this.accountRepository.findOne({
        where: { id: entry.accountId, organizationId },
      });

      if (!account) {
        throw new NotFoundException(
          `Account with ID "${entry.accountId}" not found in your organization`,
        );
      }

      if (!account.isActive) {
        throw new BadRequestException(
          `Account "${account.name}" (${account.code}) is not active`,
        );
      }
    }

    // Create journal entry and ledger entries in a transaction
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const journalEntry = queryRunner.manager.create(JournalEntry, {
        organizationId,
        referenceType: createJournalEntryDto.referenceType,
        referenceId: createJournalEntryDto.referenceId || null,
        description: createJournalEntryDto.description || null,
        entryDate: createJournalEntryDto.entryDate
          ? new Date(createJournalEntryDto.entryDate)
          : new Date(),
      });

      const savedJournalEntry = await queryRunner.manager.save(journalEntry);

      const ledgerEntries = createJournalEntryDto.ledgerEntries.map((entry) =>
        queryRunner.manager.create(LedgerEntry, {
          journalEntryId: savedJournalEntry.id,
          accountId: entry.accountId,
          debit: Number(entry.debit) || 0,
          credit: Number(entry.credit) || 0,
        }),
      );

      await queryRunner.manager.save(ledgerEntries);

      await queryRunner.commitTransaction();

      // Reload with relations
      return this.journalEntryRepository.findOne({
        where: { id: savedJournalEntry.id },
        relations: ['ledgerEntries', 'ledgerEntries.account', 'organization'],
      }) as Promise<JournalEntry>;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAllJournalEntries(
    organizationId: string,
    filters?: {
      referenceType?: ReferenceType;
      referenceId?: string;
      dateFrom?: string;
      dateTo?: string;
    },
  ): Promise<JournalEntry[]> {
    const queryBuilder = this.journalEntryRepository
      .createQueryBuilder('journal')
      .where('journal.organizationId = :organizationId', { organizationId })
      .leftJoinAndSelect('journal.ledgerEntries', 'ledger')
      .leftJoinAndSelect('ledger.account', 'account')
      .leftJoinAndSelect('journal.organization', 'organization')
      .orderBy('journal.entryDate', 'DESC')
      .addOrderBy('journal.createdAt', 'DESC');

    if (filters?.referenceType) {
      queryBuilder.andWhere('journal.referenceType = :referenceType', {
        referenceType: filters.referenceType,
      });
    }

    if (filters?.referenceId) {
      queryBuilder.andWhere('journal.referenceId = :referenceId', {
        referenceId: filters.referenceId,
      });
    }

    if (filters?.dateFrom) {
      queryBuilder.andWhere('journal.entryDate >= :dateFrom', {
        dateFrom: filters.dateFrom,
      });
    }

    if (filters?.dateTo) {
      queryBuilder.andWhere('journal.entryDate <= :dateTo', {
        dateTo: filters.dateTo,
      });
    }

    return queryBuilder.getMany();
  }

  async getLedgerForAccount(
    accountId: string,
    organizationId: string,
    filters?: {
      dateFrom?: string;
      dateTo?: string;
    },
  ): Promise<LedgerEntry[]> {
    // Validate account belongs to organization
    const account = await this.accountRepository.findOne({
      where: { id: accountId, organizationId },
    });

    if (!account) {
      throw new NotFoundException(
        `Account with ID "${accountId}" not found in your organization`,
      );
    }

    const queryBuilder = this.ledgerEntryRepository
      .createQueryBuilder('ledger')
      .where('ledger.accountId = :accountId', { accountId })
      .leftJoinAndSelect('ledger.journalEntry', 'journal')
      .leftJoinAndSelect('ledger.account', 'account')
      .andWhere('journal.organizationId = :organizationId', { organizationId })
      .orderBy('journal.entryDate', 'ASC')
      .addOrderBy('ledger.createdAt', 'ASC');

    if (filters?.dateFrom) {
      queryBuilder.andWhere('journal.entryDate >= :dateFrom', {
        dateFrom: filters.dateFrom,
      });
    }

    if (filters?.dateTo) {
      queryBuilder.andWhere('journal.entryDate <= :dateTo', {
        dateTo: filters.dateTo,
      });
    }

    return queryBuilder.getMany();
  }

  async getAccountBalance(
    accountId: string,
    organizationId: string,
    asOfDate?: Date,
  ): Promise<{ account: Account; balance: number; debitTotal: number; creditTotal: number }> {
    const account = await this.findOneAccount(accountId, organizationId);

    const queryBuilder = this.ledgerEntryRepository
      .createQueryBuilder('ledger')
      .leftJoin('ledger.journalEntry', 'journal')
      .where('ledger.accountId = :accountId', { accountId })
      .andWhere('journal.organizationId = :organizationId', { organizationId })
      .select('SUM(ledger.debit)', 'debitTotal')
      .addSelect('SUM(ledger.credit)', 'creditTotal');

    if (asOfDate) {
      queryBuilder.andWhere('journal.entryDate <= :asOfDate', { asOfDate });
    }

    const result = await queryBuilder.getRawOne();

    const debitTotal = parseFloat(result?.debitTotal || '0');
    const creditTotal = parseFloat(result?.creditTotal || '0');

    // Calculate balance based on account type
    let balance = 0;
    switch (account.type) {
      case AccountType.ASSET:
      case AccountType.EXPENSE:
        balance = debitTotal - creditTotal;
        break;
      case AccountType.LIABILITY:
      case AccountType.EQUITY:
      case AccountType.INCOME:
        balance = creditTotal - debitTotal;
        break;
    }

    return {
      account,
      balance: parseFloat(balance.toFixed(2)),
      debitTotal: parseFloat(debitTotal.toFixed(2)),
      creditTotal: parseFloat(creditTotal.toFixed(2)),
    };
  }

  /**
   * Ensure VAT Payable account (2400) exists for organization
   * Creates it if missing
   */
  async ensureVATPayableAccount(organizationId: string): Promise<Account> {
    let vatPayable = await this.accountRepository.findOne({
      where: { code: '2400', organizationId, type: AccountType.LIABILITY },
    });

    if (!vatPayable) {
      // Find or create parent Liabilities account (2000)
      let liabilitiesParent = await this.accountRepository.findOne({
        where: { code: '2000', organizationId, type: AccountType.LIABILITY },
      });

      if (!liabilitiesParent) {
        liabilitiesParent = await this.accountRepository.save(
          this.accountRepository.create({
            code: '2000',
            name: 'Liabilities',
            nameAr: 'الخصوم',
            type: AccountType.LIABILITY,
            organizationId,
            isActive: true,
          }),
        );
      }

      vatPayable = await this.accountRepository.save(
        this.accountRepository.create({
          code: '2400',
          name: 'VAT Payable',
          nameAr: 'الضريبة المستحقة',
          type: AccountType.LIABILITY,
          parentId: liabilitiesParent.id,
          organizationId,
          isActive: true,
        }),
      );
    }

    return vatPayable;
  }

  /**
   * Ensure all required default accounts exist
   * Creates missing accounts automatically
   */
  async ensureDefaultAccounts(organizationId: string): Promise<{
    accountsReceivable: Account;
    serviceRevenue: Account;
    salesRevenue: Account;
    inventory: Account;
    cogs: Account;
    vatPayable: Account;
  }> {
    // Accounts Receivable (1200) - As per user requirements
    let accountsReceivable = await this.accountRepository.findOne({
      where: { code: '1200', organizationId, type: AccountType.ASSET },
    });

    if (!accountsReceivable) {
      const assetsParent = await this.accountRepository.findOne({
        where: { code: '1000', organizationId, type: AccountType.ASSET },
      });

      accountsReceivable = await this.accountRepository.save(
        this.accountRepository.create({
          code: '1200',
          name: 'Accounts Receivable',
          nameAr: 'العملاء',
          type: AccountType.ASSET,
          parentId: assetsParent?.id || null,
          organizationId,
          isActive: true,
        }),
      );
    }

    // Service Revenue (4100)
    let serviceRevenue = await this.accountRepository.findOne({
      where: { code: '4100', organizationId, type: AccountType.INCOME },
    });

    if (!serviceRevenue) {
      const revenueParent = await this.accountRepository.findOne({
        where: { code: '4000', organizationId, type: AccountType.INCOME },
      });

      serviceRevenue = await this.accountRepository.save(
        this.accountRepository.create({
          code: '4100',
          name: 'Service Revenue',
          nameAr: 'إيرادات الخدمات',
          type: AccountType.INCOME,
          parentId: revenueParent?.id || null,
          organizationId,
          isActive: true,
        }),
      );
    }

    // Sales Revenue (4200)
    let salesRevenue = await this.accountRepository.findOne({
      where: { code: '4200', organizationId, type: AccountType.INCOME },
    });

    if (!salesRevenue) {
      const revenueParent = await this.accountRepository.findOne({
        where: { code: '4000', organizationId, type: AccountType.INCOME },
      });

      salesRevenue = await this.accountRepository.save(
        this.accountRepository.create({
          code: '4200',
          name: 'Sales Revenue',
          nameAr: 'إيرادات المبيعات',
          type: AccountType.INCOME,
          parentId: revenueParent?.id || null,
          organizationId,
          isActive: true,
        }),
      );
    }

    // Inventory (1400)
    let inventory = await this.accountRepository.findOne({
      where: { code: '1400', organizationId, type: AccountType.ASSET },
    });

    if (!inventory) {
      const assetsParent = await this.accountRepository.findOne({
        where: { code: '1000', organizationId, type: AccountType.ASSET },
      });

      inventory = await this.accountRepository.save(
        this.accountRepository.create({
          code: '1400',
          name: 'Inventory',
          nameAr: 'المخزون',
          type: AccountType.ASSET,
          parentId: assetsParent?.id || null,
          organizationId,
          isActive: true,
        }),
      );
    }

    // COGS (5000) - Note: User mentioned 5000 but it's parent, we need 5100 or create under 5000
    let cogs = await this.accountRepository.findOne({
      where: { code: '5000', organizationId, type: AccountType.EXPENSE },
    });

    if (!cogs) {
      cogs = await this.accountRepository.save(
        this.accountRepository.create({
          code: '5000',
          name: 'Cost of Goods Sold',
          nameAr: 'تكلفة البضاعة المباعة',
          type: AccountType.EXPENSE,
          organizationId,
          isActive: true,
        }),
      );
    }

    // VAT Payable (2400)
    const vatPayable = await this.ensureVATPayableAccount(organizationId);

    return {
      accountsReceivable,
      serviceRevenue,
      salesRevenue,
      inventory,
      cogs,
      vatPayable,
    };
  }

  // Helper method to post invoice entry automatically with full IFRS & VAT compliance
  async postInvoiceEntry(
    invoiceId: string,
    invoiceItems: Array<{
      id: string;
      itemType: string;
      price: number;
      taxPercent: number;
      quantity?: number;
      costPrice?: number;
      inventoryItemId?: string | null;
    }>,
    subtotal: number,
    taxAmount: number,
    total: number,
    organizationId: string,
  ): Promise<JournalEntry[]> {
    // Ensure all required accounts exist
    const accounts = await this.ensureDefaultAccounts(organizationId);

    const journalEntries: JournalEntry[] = [];
    const ledgerEntries: Array<{
      accountId: string;
      debit: number;
      credit: number;
    }> = [];

    // Separate service and inventory items
    const serviceItems = invoiceItems.filter((item) => item.itemType === 'service');
    const inventoryItems = invoiceItems.filter((item) => item.itemType === 'inventory');

    // Calculate service revenue and inventory sales revenue
    const serviceRevenueAmount = serviceItems.reduce(
      (sum, item) => sum + Number(item.price) * (item.quantity || 1),
      0,
    );
    const inventorySalesAmount = inventoryItems.reduce(
      (sum, item) => sum + Number(item.price) * (item.quantity || 1),
      0,
    );

    // Main invoice entry: Debit A/R, Credit Revenue(s), Credit VAT
    // Accounts Receivable (1200) Dr - As per user requirements
    ledgerEntries.push({
      accountId: accounts.accountsReceivable.id,
      debit: total,
      credit: 0,
    });

    // Service Revenue (4100) Cr (if any services)
    if (serviceRevenueAmount > 0) {
      ledgerEntries.push({
        accountId: accounts.serviceRevenue.id,
        debit: 0,
        credit: serviceRevenueAmount,
      });
    }

    // Sales Revenue (4200) Cr (if any inventory items)
    if (inventorySalesAmount > 0) {
      ledgerEntries.push({
        accountId: accounts.salesRevenue.id,
        debit: 0,
        credit: inventorySalesAmount,
      });
    }

    // VAT Payable (2400) Cr
    if (taxAmount > 0) {
      ledgerEntries.push({
        accountId: accounts.vatPayable.id,
        debit: 0,
        credit: taxAmount,
      });
    }

    // Create main journal entry
    const mainEntry = await this.createJournalEntry(
      {
        referenceType: ReferenceType.INVOICE,
        referenceId: invoiceId,
        description: `Invoice #${invoiceId.substring(0, 8)}...`,
        entryDate: new Date().toISOString().split('T')[0],
        ledgerEntries,
      },
      organizationId,
    );

    journalEntries.push(mainEntry);

    // COGS and Inventory reduction for inventory items
    if (inventoryItems.length > 0) {
      const cogsLedgerEntries: Array<{
        accountId: string;
        debit: number;
        credit: number;
      }> = [];

      let totalCOGS = 0;

      for (const item of inventoryItems) {
        const itemCost = Number(item.costPrice || 0);
        const itemQuantity = Number(item.quantity || 1);
        const itemTotalCost = itemCost * itemQuantity;
        totalCOGS += itemTotalCost;
      }

      if (totalCOGS > 0) {
        // COGS (5000) Dr
        cogsLedgerEntries.push({
          accountId: accounts.cogs.id,
          debit: totalCOGS,
          credit: 0,
        });

        // Inventory (1400) Cr
        cogsLedgerEntries.push({
          accountId: accounts.inventory.id,
          debit: 0,
          credit: totalCOGS,
        });

        // Create COGS journal entry
        const cogsEntry = await this.createJournalEntry(
          {
            referenceType: ReferenceType.INVOICE,
            referenceId: invoiceId,
            description: `COGS for Invoice #${invoiceId.substring(0, 8)}...`,
            entryDate: new Date().toISOString().split('T')[0],
            ledgerEntries: cogsLedgerEntries,
          },
          organizationId,
        );

        journalEntries.push(cogsEntry);
      }
    }

    return journalEntries;
  }

  // Helper method to post payment entry automatically
  async postPaymentEntry(
    paymentId: string,
    invoiceId: string,
    amount: number,
    paymentMethod: string,
    organizationId: string,
  ): Promise<JournalEntry> {
    // Get organization with payment account settings
    const organization = await this.organizationRepository.findOne({
      where: { id: organizationId },
      relations: ['defaultCashAccount', 'defaultCardAccount', 'defaultBankAccount'],
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID "${organizationId}" not found`);
    }

    // Determine payment account based on payment method and organization settings
    let paymentAccount: Account | null = null;

    if (paymentMethod === 'cash' && organization.defaultCashAccountId) {
      paymentAccount = organization.defaultCashAccount;
    } else if (paymentMethod === 'card' && organization.defaultCardAccountId) {
      paymentAccount = organization.defaultCardAccount;
    } else if (paymentMethod === 'bank_transfer' && organization.defaultBankAccountId) {
      paymentAccount = organization.defaultBankAccount;
    }

    // Fallback to default account codes if no account is configured
    // As per user requirements: Bank (1100) for payments
    if (!paymentAccount) {
      const bankAccountCode = '1100'; // Bank Account as per user requirements

      paymentAccount = await this.accountRepository.findOne({
        where: { code: bankAccountCode, organizationId, type: AccountType.ASSET },
      });

      if (!paymentAccount) {
        // Try to create Bank account (1100) if it doesn't exist
        const assetsParent = await this.accountRepository.findOne({
          where: { code: '1000', organizationId, type: AccountType.ASSET },
        });

        paymentAccount = await this.accountRepository.save(
          this.accountRepository.create({
            code: '1100',
            name: 'Bank Account',
            nameAr: 'البنك',
            type: AccountType.ASSET,
            parentId: assetsParent?.id || null,
            organizationId,
            isActive: true,
          }),
        );
      }
    }

    // Find Accounts Receivable account (1200) - As per user requirements
    let accountsReceivable = await this.accountRepository.findOne({
      where: { code: '1200', organizationId, type: AccountType.ASSET },
    });

    if (!accountsReceivable) {
      throw new NotFoundException(
        'Accounts Receivable account (1200) not found. Please initialize default accounts.',
      );
    }

    return this.createJournalEntry(
      {
        referenceType: ReferenceType.PAYMENT,
        referenceId: paymentId,
        description: `Payment for Invoice #${invoiceId.substring(0, 8)}... (${paymentMethod})`,
        entryDate: new Date().toISOString().split('T')[0],
        ledgerEntries: [
          {
            accountId: paymentAccount.id,
            debit: amount,
            credit: 0,
          },
          {
            accountId: accountsReceivable.id,
            debit: 0,
            credit: amount,
          },
        ],
      },
      organizationId,
    );
  }

  // Helper method to reverse a journal entry (for payment reversals or invoice cancellations)
  async reverseJournalEntry(
    referenceType: ReferenceType,
    referenceId: string,
    organizationId: string,
  ): Promise<JournalEntry | null> {
    const originalEntry = await this.journalEntryRepository.findOne({
      where: { referenceType, referenceId, organizationId },
      relations: ['ledgerEntries'],
    });

    if (!originalEntry) {
      return null; // No entry to reverse
    }

    // Create reversing entry with opposite debits/credits
    const reversingLedgerEntries = originalEntry.ledgerEntries.map((entry) => ({
      accountId: entry.accountId,
      debit: entry.credit, // Reverse: credit becomes debit
      credit: entry.debit, // Reverse: debit becomes credit
    }));

    return this.createJournalEntry(
      {
        referenceType: ReferenceType.MANUAL,
        referenceId: originalEntry.id, // Reference to the original entry being reversed
        description: `Reversal of ${referenceType} #${referenceId.substring(0, 8)}...`,
        entryDate: new Date().toISOString().split('T')[0],
        ledgerEntries: reversingLedgerEntries,
      },
      organizationId,
    );
  }

  // Helper method to post expense entry automatically
  async postExpenseEntry(
    expenseId: string,
    categoryName: string,
    accountCode: string | null,
    amount: number,
    paymentMethod: string,
    organizationId: string,
  ): Promise<JournalEntry> {
    // Determine cash/bank account based on payment method
    let cashAccountCode = '1100'; // Default to Cash
    let cashAccountName = 'Cash';

    if (paymentMethod === 'bank_transfer' || paymentMethod === 'card') {
      cashAccountCode = '1110';
      cashAccountName = 'Bank Account';
    } else if (paymentMethod === 'wallet') {
      cashAccountCode = '1120';
      cashAccountName = 'Wallet';
    }

    // Find or create expense account
    let expenseAccountCode = accountCode || '5000'; // Default expense account
    let expenseAccount = await this.accountRepository.findOne({
      where: { code: expenseAccountCode, organizationId, type: AccountType.EXPENSE },
    });

    if (!expenseAccount) {
      expenseAccount = await this.accountRepository.save(
        this.accountRepository.create({
          code: expenseAccountCode,
          name: `${categoryName} Expense`,
          type: AccountType.EXPENSE,
          organizationId,
        }),
      );
    }

    // Find or create cash/bank account
    let cashAccount = await this.accountRepository.findOne({
      where: { code: cashAccountCode, organizationId, type: AccountType.ASSET },
    });

    if (!cashAccount) {
      cashAccount = await this.accountRepository.save(
        this.accountRepository.create({
          code: cashAccountCode,
          name: cashAccountName,
          type: AccountType.ASSET,
          organizationId,
        }),
      );
    }

    return this.createJournalEntry(
      {
        referenceType: ReferenceType.MANUAL, // Expenses are manual entries
        referenceId: expenseId,
        description: `Expense: ${categoryName}`,
        entryDate: new Date().toISOString().split('T')[0],
        ledgerEntries: [
          {
            accountId: expenseAccount.id,
            debit: amount,
            credit: 0,
          },
          {
            accountId: cashAccount.id,
            debit: 0,
            credit: amount,
          },
        ],
      },
      organizationId,
    );
  }

  async initializeDefaultAccounts(organizationId: string): Promise<Account[]> {
    // Check if accounts already exist
    const existingAccounts = await this.accountRepository.find({
      where: { organizationId },
    });

    if (existingAccounts.length > 0) {
      throw new BadRequestException(
        'Default accounts already exist for this organization. Please create accounts manually or delete existing accounts first.',
      );
    }

    // Define default accounts structure with hierarchical tree and Arabic translations
    // Format: { code, name, nameAr, type, parentCode (for hierarchy) }
    const defaultAccountsData = [
      // Assets (1000-1999) - Parent account
      { code: '1000', name: 'Assets', nameAr: 'الأصول', type: AccountType.ASSET, parentCode: null },
      // Assets - Child accounts
      // Note: As per user requirements: 1100 = Bank (for payments), 1200 = Accounts Receivable
      { code: '1100', name: 'Bank Account', nameAr: 'البنك', type: AccountType.ASSET, parentCode: '1000' },
      { code: '1200', name: 'Accounts Receivable', nameAr: 'العملاء', type: AccountType.ASSET, parentCode: '1000' },
      { code: '1300', name: 'Cash', nameAr: 'الصندوق', type: AccountType.ASSET, parentCode: '1000' },
      { code: '1400', name: 'Inventory', nameAr: 'المخزون', type: AccountType.ASSET, parentCode: '1000' },
      { code: '1500', name: 'Fixed Assets', nameAr: 'الأصول الثابتة', type: AccountType.ASSET, parentCode: '1000' },

      // Liabilities (2000-2999) - Parent account
      { code: '2000', name: 'Liabilities', nameAr: 'الخصوم', type: AccountType.LIABILITY, parentCode: null },
      // Liabilities - Child accounts
      { code: '2100', name: 'Accounts Payable', nameAr: 'الموردين', type: AccountType.LIABILITY, parentCode: '2000' },
      { code: '2200', name: 'Accrued Expenses', nameAr: 'المصروفات المستحقة', type: AccountType.LIABILITY, parentCode: '2000' },
      { code: '2300', name: 'Short-term Loans', nameAr: 'القروض قصيرة الأجل', type: AccountType.LIABILITY, parentCode: '2000' },

      // Equity (3000-3999) - Parent account
      { code: '3000', name: 'Owner Equity', nameAr: 'حقوق الملكية', type: AccountType.EQUITY, parentCode: null },
      // Equity - Child accounts
      { code: '3100', name: 'Capital', nameAr: 'رأس المال', type: AccountType.EQUITY, parentCode: '3000' },
      { code: '3200', name: 'Retained Earnings', nameAr: 'الأرباح المحتجزة', type: AccountType.EQUITY, parentCode: '3000' },
      { code: '3300', name: 'Current Year Earnings', nameAr: 'أرباح السنة الحالية', type: AccountType.EQUITY, parentCode: '3000' },

      // Income (4000-4999) - Parent account
      { code: '4000', name: 'Revenue', nameAr: 'الإيرادات', type: AccountType.INCOME, parentCode: null },
      // Income - Child accounts
      { code: '4100', name: 'Service Revenue', nameAr: 'إيرادات الخدمات', type: AccountType.INCOME, parentCode: '4000' },
      { code: '4200', name: 'Sales Revenue', nameAr: 'إيرادات المبيعات', type: AccountType.INCOME, parentCode: '4000' },
      { code: '4300', name: 'Other Income', nameAr: 'إيرادات أخرى', type: AccountType.INCOME, parentCode: '4000' },

      // Liabilities - VAT Payable (2400)
      { code: '2400', name: 'VAT Payable', nameAr: 'الضريبة المستحقة', type: AccountType.LIABILITY, parentCode: '2000' },

      // Expenses (5000-5999) - Parent account
      { code: '5000', name: 'Expenses', nameAr: 'المصاريف', type: AccountType.EXPENSE, parentCode: null },
      // Expenses - Child accounts
      { code: '5100', name: 'Salaries and Wages', nameAr: 'الرواتب والأجور', type: AccountType.EXPENSE, parentCode: '5000' },
      { code: '5200', name: 'Rent Expense', nameAr: 'مصروف الإيجار', type: AccountType.EXPENSE, parentCode: '5000' },
      { code: '5300', name: 'Utilities Expense', nameAr: 'مصروف المرافق', type: AccountType.EXPENSE, parentCode: '5000' },
      { code: '5400', name: 'Supplies Expense', nameAr: 'مواد تنظيف', type: AccountType.EXPENSE, parentCode: '5000' },
      { code: '5500', name: 'Maintenance Expense', nameAr: 'مصروف الصيانة', type: AccountType.EXPENSE, parentCode: '5000' },
      { code: '5600', name: 'Marketing Expense', nameAr: 'مصروف التسويق', type: AccountType.EXPENSE, parentCode: '5000' },
      { code: '5700', name: 'Other Expenses', nameAr: 'مصروفات أخرى', type: AccountType.EXPENSE, parentCode: '5000' },
    ];

    // Create accounts in a transaction with hierarchical structure
    const createdAccounts: Account[] = [];
    const accountMap = new Map<string, Account>(); // Map to store accounts by code for parent lookup
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // First, create all parent accounts (those without parentCode)
      const parentAccounts = defaultAccountsData.filter(acc => !acc.parentCode);
      for (const accountData of parentAccounts) {
        const account = this.accountRepository.create({
          code: accountData.code,
          name: accountData.name,
          nameAr: accountData.nameAr || null,
          type: accountData.type,
          organizationId,
          parentId: undefined,
          isActive: true,
        });
        const savedAccount = await queryRunner.manager.save(Account, account);
        createdAccounts.push(savedAccount);
        accountMap.set(accountData.code, savedAccount);
      }

      // Then, create all child accounts (those with parentCode)
      const childAccounts = defaultAccountsData.filter(acc => acc.parentCode);
      for (const accountData of childAccounts) {
        const parentAccount = accountMap.get(accountData.parentCode!);
        if (!parentAccount) {
          throw new BadRequestException(
            `Parent account with code "${accountData.parentCode}" not found`,
          );
        }

        const account = this.accountRepository.create({
          code: accountData.code,
          name: accountData.name,
          nameAr: accountData.nameAr || null,
          type: accountData.type,
          organizationId,
          parentId: parentAccount.id,
          isActive: true,
        });
        const savedAccount = await queryRunner.manager.save(Account, account);
        createdAccounts.push(savedAccount);
        accountMap.set(accountData.code, savedAccount);
      }

      await queryRunner.commitTransaction();
      return createdAccounts;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw new BadRequestException(
        `Failed to initialize default accounts: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Ensure VAT Payable account exists for all organizations
   * This can be called on startup or via an admin endpoint
   */
  async ensureVATPayableForAllOrganizations(): Promise<{ created: number; existing: number }> {
    const organizations = await this.organizationRepository.find({
      select: ['id'],
    });

    let created = 0;
    let existing = 0;

    for (const org of organizations) {
      const vatAccount = await this.accountRepository.findOne({
        where: { code: '2400', organizationId: org.id, type: AccountType.LIABILITY },
      });

      if (!vatAccount) {
        await this.ensureVATPayableAccount(org.id);
        created++;
      } else {
        existing++;
      }
    }

    return { created, existing };
  }
}
