// Enums
export enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
  CASHIER = 'cashier',
  TECHNICIAN = 'technician',
}

export enum WorkOrderStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum InvoiceStatus {
  PENDING = 'pending',
  PARTIAL = 'partial',
  PAID = 'paid',
  CANCELLED = 'cancelled',
}

export enum PaymentMethod {
  CASH = 'cash',
  CARD = 'card',
  BANK_TRANSFER = 'bank_transfer',
  WALLET = 'wallet',
  OTHER = 'other',
}

export enum AccountType {
  ASSET = 'asset',
  LIABILITY = 'liability',
  EQUITY = 'equity',
  INCOME = 'income',
  EXPENSE = 'expense',
}

export enum ReferenceType {
  INVOICE = 'invoice',
  PAYMENT = 'payment',
  MANUAL = 'manual',
}

export enum ApprovalStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum ProgramType {
  PUNCH_CARD = 'punch_card',
  PREPAID_PACKAGE = 'prepaid_package',
}

export enum VehicleType {
  SEDAN = 'sedan',
  SUV = 'suv',
  TRUCK = 'truck',
  MOTORCYCLE = 'motorcycle',
  ANY = 'any',
}

export enum LoyaltyCardStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  EXPIRED = 'expired',
  CANCELLED = 'cancelled',
}

export enum TransactionType {
  EARN = 'earn',
  REDEEM = 'redeem',
  REVERSAL = 'reversal',
}

// Base Types
export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

// User
export interface User extends BaseEntity {
  fullName: string;
  email: string;
  role: UserRole;
  roleEnum?: UserRole | null;
  roleId?: string | null;
  organizationId: string | null;
  isActive: boolean;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  fullName: string;
  email: string;
  password: string;
  role?: UserRole;
  organizationId?: string | null;
}

export interface LoginResponse {
  accessToken: string;
  user: User;
  permissions?: string[];
}

// Organization
export interface Organization extends BaseEntity {
  name: string;
  code: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  country: string | null;
  timezone: string | null;
  currency: string | null;
  logoUrl: string | null;
  taxNumber: string | null;
  taxPercentage: number | null;
  invoiceTitle: string | null;
  invoiceSequenceStart: number | null;
  defaultCashAccountId: string | null;
  defaultCardAccountId: string | null;
  defaultBankAccountId: string | null;
  isActive: boolean;
}

export interface CreateOrganizationDto {
  name: string;
  code: string;
  email?: string;
  phone?: string;
  address?: string;
  country?: string;
  timezone?: string;
}

export interface UpdateOrganizationDto {
  name?: string;
  code?: string;
  email?: string;
  phone?: string;
  address?: string;
  country?: string;
  timezone?: string;
  logoUrl?: string | null;
  taxNumber?: string | null;
  taxPercentage?: number | null;
  invoiceTitle?: string | null;
  invoiceSequenceStart?: number | null;
  defaultCashAccountId?: string | null;
  defaultCardAccountId?: string | null;
  defaultBankAccountId?: string | null;
  isActive?: boolean;
}

// Customer
export interface Customer extends BaseEntity {
  fullName: string;
  phone: string;
  email: string | null;
  address: string | null;
  notes: string | null;
  organizationId: string;
  isActive: boolean;
}

export interface CreateCustomerDto {
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
}

export interface UpdateCustomerDto {
  fullName?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  isActive?: boolean;
}

// Vehicle
export interface Vehicle extends BaseEntity {
  customerId: string;
  make: string;
  model: string;
  year: number | null;
  plateNumber: string | null;
  vin: string | null;
  color: string | null;
  photoUrl: string | null;
  vehicleType: VehicleType | null;
  notes: string | null;
  isActive: boolean;
}

export interface CreateVehicleDto {
  make: string;
  model: string;
  year?: number;
  plateNumber?: string;
  vin?: string;
  color?: string;
  photoUrl?: string;
  vehicleType?: VehicleType | null;
  notes?: string;
}

export interface UpdateVehicleDto {
  make?: string;
  model?: string;
  year?: number;
  plateNumber?: string;
  vin?: string;
  color?: string;
  photoUrl?: string;
  vehicleType?: VehicleType | null;
  notes?: string;
  isActive?: boolean;
}

// Service Group
export interface ServiceGroup extends BaseEntity {
  name: string;
  description: string | null;
  organizationId: string;
  isActive: boolean;
}

export interface CreateServiceGroupDto {
  name: string;
  description?: string;
}

export interface UpdateServiceGroupDto {
  name?: string;
  description?: string;
  isActive?: boolean;
}

// Service
export interface Service extends BaseEntity {
  name: string;
  nameAr: string | null;
  description: string | null;
  descriptionAr: string | null;
  groupId: string;
  organizationId: string;
  basePrice: number;
  suvPrice: number | null;
  truckPrice: number | null;
  motorcyclePrice: number | null;
  estimatedMinutes: number | null;
  taxPercent: number;
  isActive: boolean;
}

export interface CreateServiceDto {
  name: string;
  nameAr?: string | null;
  description?: string;
  descriptionAr?: string | null;
  groupId: string;
  basePrice: number;
  suvPrice?: number;
  truckPrice?: number;
  motorcyclePrice?: number;
  estimatedMinutes?: number;
  taxPercent?: number;
}

export interface UpdateServiceDto {
  name?: string;
  nameAr?: string | null;
  description?: string;
  descriptionAr?: string | null;
  groupId?: string;
  basePrice?: number;
  suvPrice?: number;
  truckPrice?: number;
  motorcyclePrice?: number;
  estimatedMinutes?: number;
  taxPercent?: number;
  isActive?: boolean;
}

// Work Order
export interface WorkOrder extends BaseEntity {
  workOrderNumber: string;
  customerId: string;
  vehicleId: string;
  organizationId: string;
  technicianId: string | null;
  status: WorkOrderStatus;
  description: string | null;
  notes: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  actualDurationMinutes?: number | null;
  photoUrl?: string | null;
  totalAmount: number;
  taxAmount: number;
  grandTotal: number;
  customer?: Customer;
  vehicle?: Vehicle;
  technician?: User | null;
  items?: WorkOrderItem[];
}

export interface WorkOrderItem extends BaseEntity {
  workOrderId: string;
  serviceId: string;
  serviceName: string;
  vehicleTypePriceUsed: string;
  price: number;
  taxPercent: number;
  service?: Service;
}

export interface CreateWorkOrderDto {
  customerId: string;
  vehicleId: string;
  technicianId?: string | null;
  description?: string;
  notes?: string;
}

export interface UpdateWorkOrderDto {
  technicianId?: string | null;
  description?: string;
  notes?: string;
  photoUrl?: string | null;
}

export interface AddServiceDto {
  serviceId: string;
  vehicleType: 'sedan' | 'suv' | 'truck' | 'motorcycle';
}

export interface WorkOrderHistory extends BaseEntity {
  workOrderId: string;
  organizationId: string;
  changedBy: string | null;
  fieldChanged: string;
  oldValue: string | null;
  newValue: string | null;
  changedByUser?: User | null;
}

export interface ChangeStatusDto {
  status: WorkOrderStatus;
}

// Invoice
export interface Invoice extends BaseEntity {
  invoiceNumber: string;
  workOrderId: string;
  customerId: string;
  organizationId: string;
  subtotal: number;
  taxAmount: number;
  total: number;
  paidAmount: number;
  dueAmount: number;
  status: InvoiceStatus;
  notes: string | null;
  workOrder?: WorkOrder;
  customer?: Customer;
  items?: InvoiceItem[];
}

export interface InvoiceItem extends BaseEntity {
  invoiceId: string;
  workOrderItemId: string;
  serviceName: string;
  price: number;
  taxPercent: number;
}

export interface CreateInvoiceDto {
  workOrderId: string;
  notes?: string;
}

export interface UpdateInvoiceDto {
  notes?: string;
  status?: InvoiceStatus;
}

// Payment
export interface Payment extends BaseEntity {
  invoiceId: string;
  organizationId: string;
  amount: number;
  method: PaymentMethod;
  referenceNumber: string | null;
  paymentDate: string;
  notes: string | null;
  isReversed: boolean;
  invoice?: Invoice;
}

export interface CreatePaymentDto {
  invoiceId: string;
  amount: number;
  method: PaymentMethod;
  referenceNumber?: string;
  paymentDate?: string;
  notes?: string;
}

export interface UpdatePaymentDto {
  referenceNumber?: string;
  notes?: string;
}

// Account
export interface Account extends BaseEntity {
  organizationId: string;
  code: string;
  name: string;
  nameAr?: string | null;
  type: AccountType;
  parentId: string | null;
  isActive: boolean;
  currentBalance?: number; // Balance from backend API
  parent?: Account;
  children?: Account[];
}

export interface CreateAccountDto {
  code: string;
  name: string;
  type: AccountType;
  parentId?: string;
}

export interface UpdateAccountDto {
  code?: string;
  name?: string;
  type?: AccountType;
  parentId?: string | null;
  isActive?: boolean;
}

// Journal Entry
export interface JournalEntry extends BaseEntity {
  organizationId: string;
  referenceType: ReferenceType;
  referenceId: string | null;
  description: string | null;
  entryDate: string;
  ledgerEntries?: LedgerEntry[];
}

export interface LedgerEntry extends BaseEntity {
  journalEntryId: string;
  accountId: string;
  debit: number;
  credit: number;
  account?: Account;
  journalEntry?: JournalEntry;
}

export interface CreateJournalEntryDto {
  referenceType?: ReferenceType;
  referenceId?: string;
  description?: string;
  entryDate?: string;
  ledgerEntries: {
    accountId: string;
    debit: number;
    credit: number;
  }[];
}

// Expense Category
export interface ExpenseCategory extends BaseEntity {
  organizationId: string;
  name: string;
  description: string | null;
  accountCode: string | null;
  isActive: boolean;
}

export interface CreateExpenseCategoryDto {
  name: string;
  description?: string;
  accountCode?: string;
  isActive?: boolean;
}

export interface UpdateExpenseCategoryDto {
  name?: string;
  description?: string;
  accountCode?: string;
  isActive?: boolean;
}

// Expense
export interface Expense extends BaseEntity {
  organizationId: string;
  categoryId: string;
  amount: number;
  description: string | null;
  paymentMethod: PaymentMethod;
  expenseDate: string;
  referenceNumber: string | null;
  receiptUrls: string[] | null;
  createdByUserId: string;
  approvalStatus: ApprovalStatus;
  approvedByUserId: string | null;
  category?: ExpenseCategory;
  createdBy?: User;
  approvedBy?: User | null;
}

export interface CreateExpenseDto {
  categoryId: string;
  amount: number;
  description?: string;
  paymentMethod: PaymentMethod;
  expenseDate?: string;
  referenceNumber?: string;
  receiptUrls?: string[];
}

export interface UpdateExpenseDto {
  categoryId?: string;
  amount?: number;
  description?: string;
  paymentMethod?: PaymentMethod;
  expenseDate?: string;
  referenceNumber?: string;
  receiptUrls?: string[];
}

// Loyalty Program
export interface LoyaltyProgram extends BaseEntity {
  organizationId: string;
  name: string;
  description: string | null;
  programType: ProgramType;
  requiredVisits: number | null;
  freeVisits: number | null;
  totalCredits: number | null;
  applicableServiceGroupId: string | null;
  applicableServiceId: string | null;
  applicableVehicleType: VehicleType;
  maxCardsPerCustomer: number | null;
  validFrom: string | null;
  validTo: string | null;
  isActive: boolean;
}

export interface CreateLoyaltyProgramDto {
  name: string;
  description?: string;
  programType: ProgramType;
  requiredVisits?: number;
  freeVisits?: number;
  totalCredits?: number;
  applicableServiceGroupId?: string;
  applicableServiceId?: string;
  applicableVehicleType?: VehicleType;
  maxCardsPerCustomer?: number;
  validFrom?: string;
  validTo?: string;
}

export interface UpdateLoyaltyProgramDto {
  name?: string;
  description?: string;
  programType?: ProgramType;
  requiredVisits?: number;
  freeVisits?: number;
  totalCredits?: number;
  applicableServiceGroupId?: string;
  applicableServiceId?: string;
  applicableVehicleType?: VehicleType;
  maxCardsPerCustomer?: number;
  validFrom?: string;
  validTo?: string;
  isActive?: boolean;
}

// Loyalty Card
export interface LoyaltyCard extends BaseEntity {
  organizationId: string;
  programId: string;
  customerId: string;
  vehicleId: string | null;
  currentVisits: number;
  remainingCredits: number | null;
  totalUsed: number;
  status: LoyaltyCardStatus;
  startedAt: string;
  expiresAt: string | null;
  notes: string | null;
  program?: LoyaltyProgram;
  customer?: Customer;
  vehicle?: Vehicle | null;
}

export interface CreateLoyaltyCardDto {
  programId: string;
  customerId: string;
  vehicleId?: string;
  expiresAt?: string;
  notes?: string;
}

export interface UpdateLoyaltyCardDto {
  status?: LoyaltyCardStatus;
  notes?: string;
  expiresAt?: string | Date;
}

// Loyalty Transaction
export interface LoyaltyTransaction {
  id: string;
  organizationId: string;
  loyaltyCardId: string;
  programId: string;
  customerId: string;
  vehicleId: string | null;
  workOrderId: string | null;
  invoiceId: string | null;
  type: TransactionType;
  units: number;
  isFreeWash: boolean;
  description: string | null;
  createdAt: string;
}

// API Response Types
export interface ApiError {
  message: string;
  error: string;
  statusCode: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

