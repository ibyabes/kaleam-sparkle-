# Kaleam Wash Backend Development Roadmap

## ✅ Completed Steps

- [x] **PostgreSQL Setup**
  - PostgreSQL 16 installed and running
  - Database `kaleamwash` created
  - User `postgres` created with proper permissions
  - Connection verified and working

- [x] **Database Layer**
  - TypeORM configured and connected
  - Environment variables validated
  - Auto-synchronization enabled (development mode)

- [x] **Auth Module**
  - User entity created with all required fields
  - Registration endpoint working (`POST /auth/register`)
  - Login endpoint working (`POST /auth/login`)
  - JWT authentication implemented
  - JWT strategy and guards configured
  - Password hashing with bcrypt

### Database Tables Created

**users** table structure:
- `id` (uuid, primary key)
- `full_name` (varchar)
- `email` (varchar, unique)
- `password` (varchar, hashed)
- `role` (enum: admin, manager, cashier, technician)
- `organization_id` (varchar, nullable)
- `created_at` (timestamp)
- `updated_at` (timestamp)

### Verified Functionality

✅ TypeORM successfully connected to PostgreSQL  
✅ Users table auto-created by TypeORM  
✅ Registration endpoint creates users with hashed passwords  
✅ Login endpoint returns JWT tokens  
✅ JWT tokens contain: userId, email, role, organizationId  

---

## 📋 Next Steps - Development Roadmap

### Phase 1: Core Foundation (Priority: HIGH)

#### 1. Organizations Module ⬜
**Purpose:** Multi-tenant support - each organization is isolated

**Files to Create:**
- `src/organizations/entities/organization.entity.ts`
- `src/organizations/dto/create-organization.dto.ts`
- `src/organizations/dto/update-organization.dto.ts`
- `src/organizations/organizations.service.ts`
- `src/organizations/organizations.controller.ts`
- `src/organizations/organizations.module.ts`

**Entity Fields:**
- id (uuid)
- companyName (string)
- phone, mobile, email (string, nullable)
- address, city, country (string)
- logoUrl (string, nullable)
- taxNumber, taxPercentage (numeric, nullable)
- invoiceTitle, invoiceSequenceStart (string, integer)
- defaultCashAccountId, defaultCardAccountId, defaultBankAccountId (uuid, nullable)
- createdAt, updatedAt

**Endpoints:**
- `GET /organizations` - Get current user's organization
- `PATCH /organizations` - Update organization
- `POST /organizations/logo` - Upload logo

**Dependencies:**
- Link to Users (one-to-many)
- Storage service for logo uploads

---

#### 2. Users Module (Management) ⬜
**Purpose:** User management, profile updates, role management

**Files to Create:**
- `src/users/dto/update-user.dto.ts`
- `src/users/dto/change-password.dto.ts`
- `src/users/users.service.ts`
- `src/users/users.controller.ts`
- `src/users/users.module.ts`

**Note:** User entity already exists in Auth module, but we'll create a Users module for management operations.

**Endpoints:**
- `GET /users` - List users (admin/manager only)
- `GET /users/:id` - Get user details
- `PATCH /users/:id` - Update user
- `DELETE /users/:id` - Delete user (soft delete)
- `PATCH /users/:id/password` - Change password
- `GET /users/me` - Get current user profile
- `PATCH /users/me` - Update current user profile

**Features:**
- Role-based access control
- Soft delete
- Profile picture upload

---

### Phase 2: Customer Management (Priority: HIGH)

#### 3. Customers Module ⬜
**Purpose:** Customer and vehicle management

**Files to Create:**
- `src/customers/entities/customer.entity.ts`
- `src/customers/dto/create-customer.dto.ts`
- `src/customers/dto/update-customer.dto.ts`
- `src/customers/customers.service.ts`
- `src/customers/customers.controller.ts`
- `src/customers/customers.module.ts`

**Entity Fields:**
- id (uuid)
- organizationId (uuid, foreign key)
- name (string)
- phone, email (string, nullable)
- address, country (string, nullable)
- isDeleted (boolean, default: false)
- createdAt, updatedAt

**Endpoints:**
- `GET /customers` - List customers (with pagination, filters)
- `POST /customers` - Create customer
- `GET /customers/:id` - Get customer details
- `PATCH /customers/:id` - Update customer
- `DELETE /customers/:id` - Soft delete customer
- `GET /customers/:id/vehicles` - Get customer vehicles
- `GET /customers/:id/work-orders` - Get customer work orders
- `GET /customers/:id/invoices` - Get customer invoices

---

#### 4. Vehicles Module ⬜
**Purpose:** Vehicle management linked to customers

**Files to Create:**
- `src/vehicles/entities/vehicle.entity.ts`
- `src/vehicles/dto/create-vehicle.dto.ts`
- `src/vehicles/dto/update-vehicle.dto.ts`
- `src/vehicles/vehicles.service.ts`
- `src/vehicles/vehicles.controller.ts`
- `src/vehicles/vehicles.module.ts`

**Entity Fields:**
- id (uuid)
- organizationId (uuid, foreign key)
- customerId (uuid, foreign key to customers)
- plateNumber (string)
- vehicleType (enum: sedan, suv, truck, motorcycle)
- photoUrl (string, nullable)
- createdAt, updatedAt

**Endpoints:**
- `GET /vehicles` - List vehicles
- `POST /vehicles` - Create vehicle
- `GET /vehicles/:id` - Get vehicle details
- `PATCH /vehicles/:id` - Update vehicle
- `DELETE /vehicles/:id` - Delete vehicle
- `POST /vehicles/:id/photo` - Upload vehicle photo

---

### Phase 3: Service Management (Priority: MEDIUM)

#### 5. Services Module ⬜
**Purpose:** Service definitions and pricing

**Files to Create:**
- `src/services/entities/service-group.entity.ts`
- `src/services/entities/service.entity.ts`
- `src/services/dto/create-service.dto.ts`
- `src/services/dto/update-service.dto.ts`
- `src/services/services.service.ts`
- `src/services/services.controller.ts`
- `src/services/services.module.ts`

**Entity Fields (Service):**
- id (uuid)
- organizationId (uuid)
- groupId (uuid, foreign key to service_groups)
- name, nameAr (string)
- description, descriptionAr (string, nullable)
- sedanPrice, suvPrice, motorcyclePrice, truckPrice (numeric)
- estimatedTime (integer, minutes)
- taxPercentage (numeric)
- commissionEnabled (boolean)
- isActive (boolean)
- createdAt, updatedAt

**Endpoints:**
- `GET /services` - List services
- `POST /services` - Create service
- `GET /services/:id` - Get service
- `PATCH /services/:id` - Update service
- `DELETE /services/:id` - Delete service
- `GET /service-groups` - List service groups

---

### Phase 4: Work Orders & Invoicing (Priority: HIGH)

#### 6. Work Orders Module ⬜
**Purpose:** Core business logic - work order management

**Files to Create:**
- `src/work-orders/entities/work-order.entity.ts`
- `src/work-orders/dto/create-work-order.dto.ts`
- `src/work-orders/dto/update-work-order.dto.ts`
- `src/work-orders/work-orders.service.ts`
- `src/work-orders/work-orders.controller.ts`
- `src/work-orders/work-orders.module.ts`

**Entity Fields:**
- id (uuid)
- organizationId (uuid)
- workOrderNumber (string, auto-generated)
- customerId, vehicleId, serviceId (uuid, foreign keys)
- technicianId (uuid, foreign key to users)
- status (enum: waiting, in_progress, completed, cancelled)
- queueNumber, queueDate (integer, date)
- startedAt, estimatedCompletion, actualCompletion (timestamp, nullable)
- loyaltyCardId (uuid, nullable, foreign key)
- isLoyaltyService (boolean)
- loyaltyDiscountAmount (numeric)
- notes (text, nullable)
- createdAt, updatedAt

**Endpoints:**
- `GET /work-orders` - List work orders (with filters)
- `POST /work-orders` - Create work order
- `GET /work-orders/:id` - Get work order
- `PATCH /work-orders/:id` - Update work order
- `DELETE /work-orders/:id` - Cancel work order
- `POST /work-orders/:id/start` - Start work order
- `POST /work-orders/:id/complete` - Complete work order
- `POST /work-orders/:id/cancel` - Cancel work order
- `GET /work-orders/:id/invoice` - Get associated invoice

**Features:**
- Auto-generate work order numbers (W-YY-MM-XXXXX)
- Daily queue number generation
- Loyalty card integration
- Status workflow management

---

#### 7. Invoices Module ⬜
**Purpose:** Invoice generation and management

**Files to Create:**
- `src/invoices/entities/invoice.entity.ts`
- `src/invoices/dto/create-invoice.dto.ts`
- `src/invoices/dto/update-invoice.dto.ts`
- `src/invoices/invoices.service.ts`
- `src/invoices/invoices.controller.ts`
- `src/invoices/invoices.module.ts`

**Entity Fields:**
- id (uuid)
- organizationId (uuid)
- invoiceNumber (string, auto-generated)
- customerId, workOrderId (uuid, foreign keys)
- loyaltyCardId (uuid, nullable)
- subtotal, taxAmount, loyaltyDiscountAmount, totalAmount (numeric)
- status (enum: pending, partial, paid)
- createdAt, updatedAt

**Endpoints:**
- `GET /invoices` - List invoices
- `POST /invoices` - Create invoice (from work order)
- `GET /invoices/:id` - Get invoice
- `PATCH /invoices/:id` - Update invoice
- `DELETE /invoices/:id` - Delete invoice
- `GET /invoices/:id/payments` - Get invoice payments
- `POST /invoices/:id/payments` - Add payment to invoice
- `GET /invoices/:id/pdf` - Generate PDF invoice

**Features:**
- Auto-generate invoice numbers
- Calculate totals automatically
- Link to work orders
- Payment tracking

---

#### 8. Payments Module ⬜
**Purpose:** Payment processing for invoices

**Files to Create:**
- `src/payments/entities/payment.entity.ts`
- `src/payments/dto/create-payment.dto.ts`
- `src/payments/payments.service.ts`
- `src/payments/payments.controller.ts`
- `src/payments/payments.module.ts`

**Entity Fields:**
- id (uuid)
- organizationId (uuid)
- invoiceId (uuid, foreign key)
- paymentAccountId (uuid, foreign key to accounts)
- amount (numeric)
- paymentMethod (enum: cash, bank_transfer, cheque, credit_card)
- paymentDate (timestamp)
- paymentReference, notes (string, nullable)
- createdAt

**Endpoints:**
- `GET /payments` - List payments
- `POST /payments` - Create payment
- `GET /payments/:id` - Get payment
- `DELETE /payments/:id` - Delete payment

**Features:**
- Update invoice status automatically
- Create accounting transactions
- Multiple payment methods

---

### Phase 5: Accounting System (Priority: MEDIUM)

#### 9. Accounts Module ⬜
**Purpose:** Chart of accounts management

**Files to Create:**
- `src/accounts/entities/account.entity.ts`
- `src/accounts/dto/create-account.dto.ts`
- `src/accounts/dto/update-account.dto.ts`
- `src/accounts/accounts.service.ts`
- `src/accounts/accounts.controller.ts`
- `src/accounts/accounts.module.ts`

**Entity Fields:**
- id (uuid)
- organizationId (uuid)
- parentAccountId (uuid, nullable, self-referential)
- accountCode (string, e.g., "1100", "5200")
- accountName, accountNameAr (string)
- accountType (enum: asset, liability, equity, revenue, expense)
- openingBalance, currentBalance (numeric)
- isSystemAccount (boolean)
- isActive (boolean)
- description, descriptionAr (string, nullable)
- createdAt, updatedAt

**Endpoints:**
- `GET /accounts` - List accounts (tree structure)
- `POST /accounts` - Create account
- `GET /accounts/:id` - Get account
- `PATCH /accounts/:id` - Update account
- `DELETE /accounts/:id` - Delete account
- `GET /accounts/:id/ledger` - Get account ledger
- `POST /accounts/initialize-default` - Initialize default accounts

**Features:**
- Hierarchical account structure
- Auto-calculate balances
- Default account initialization

---

#### 10. Transactions Module ⬜
**Purpose:** Double-entry accounting transactions

**Files to Create:**
- `src/transactions/entities/transaction.entity.ts`
- `src/transactions/dto/create-transaction.dto.ts`
- `src/transactions/transactions.service.ts`
- `src/transactions/transactions.controller.ts`
- `src/transactions/transactions.module.ts`

**Entity Fields:**
- id (uuid)
- organizationId (uuid)
- transactionNumber (string, auto-generated)
- transactionDate (date)
- transactionType (enum: invoice_payment, expense, adjustment, opening_balance, transfer)
- accountId (uuid, foreign key)
- debitAmount, creditAmount (numeric)
- referenceType, referenceId (string, uuid)
- description, descriptionAr (string)
- status (enum: draft, pending, approved, rejected)
- createdBy, approvedBy (uuid, nullable)
- approvedAt (timestamp, nullable)
- notes (string, nullable)
- createdAt, updatedAt

**Endpoints:**
- `GET /transactions` - List transactions
- `POST /transactions` - Create transaction
- `GET /transactions/:id` - Get transaction
- `PATCH /transactions/:id` - Update transaction
- `DELETE /transactions/:id` - Delete transaction

**Features:**
- Double-entry bookkeeping
- Auto-update account balances
- Transaction approval workflow

---

### Phase 6: Expenses & Approvals (Priority: MEDIUM)

#### 11. Expenses Module ⬜
**Purpose:** Expense management with approval workflow

**Files to Create:**
- `src/expenses/entities/expense.entity.ts`
- `src/expenses/entities/expense-approver.entity.ts`
- `src/expenses/entities/expense-approval.entity.ts`
- `src/expenses/dto/create-expense.dto.ts`
- `src/expenses/dto/update-expense.dto.ts`
- `src/expenses/expenses.service.ts`
- `src/expenses/expenses.controller.ts`
- `src/expenses/expenses.module.ts`

**Entity Fields (Expense):**
- id (uuid)
- organizationId (uuid)
- expenseNumber (string, auto-generated)
- expenseCategoryId (uuid, foreign key to accounts)
- paidFromAccountId (uuid, foreign key to accounts)
- amount (numeric)
- expenseDate (date)
- description, descriptionAr (string)
- vendorName, vendorPhone (string, nullable)
- paymentMethod (enum)
- receiptUrl (string, nullable)
- status (enum: draft, pending_approval, approved, rejected, paid)
- createdBy, approvedBy (uuid, nullable)
- approvedAt (timestamp, nullable)
- notes (string, nullable)
- createdAt, updatedAt

**Endpoints:**
- `GET /expenses` - List expenses
- `POST /expenses` - Create expense
- `GET /expenses/:id` - Get expense
- `PATCH /expenses/:id` - Update expense
- `DELETE /expenses/:id` - Delete expense
- `POST /expenses/:id/submit` - Submit for approval
- `POST /expenses/:id/approve` - Approve expense
- `POST /expenses/:id/reject` - Reject expense
- `GET /expenses/:id/approvals` - Get approval history

**Features:**
- Multi-level approval workflow
- Receipt upload
- Automatic accounting entries

---

### Phase 7: Loyalty System (Priority: LOW)

#### 12. Loyalty Cards Module ⬜
**Purpose:** Loyalty card management (prepaid packages & stamp rewards)

**Files to Create:**
- `src/loyalty-cards/entities/loyalty-card-type.entity.ts`
- `src/loyalty-cards/entities/customer-loyalty-card.entity.ts`
- `src/loyalty-cards/entities/loyalty-card-transaction.entity.ts`
- `src/loyalty-cards/dto/create-loyalty-card.dto.ts`
- `src/loyalty-cards/dto/use-loyalty-card.dto.ts`
- `src/loyalty-cards/loyalty-cards.service.ts`
- `src/loyalty-cards/loyalty-cards.controller.ts`
- `src/loyalty-cards/loyalty-cards.module.ts`

**Entity Fields (Loyalty Card Type):**
- id (uuid)
- organizationId (uuid)
- cardType (enum: prepaid_package, stamp_reward)
- name, nameAr (string)
- description, descriptionAr (string, nullable)
- packagePrice (numeric, nullable)
- servicesCount (integer, nullable)
- visitsRequired (integer, nullable)
- freeVisitsEarned (integer, nullable)
- validForDays (integer)
- isActive (boolean)
- createdAt, updatedAt

**Endpoints:**
- `GET /loyalty-card-types` - List card types
- `POST /loyalty-card-types` - Create card type
- `GET /loyalty-cards` - List customer loyalty cards
- `POST /loyalty-cards` - Sell/create loyalty card
- `GET /loyalty-cards/:id` - Get loyalty card
- `POST /loyalty-cards/:id/use` - Use loyalty card service
- `POST /loyalty-cards/:id/validate` - Validate loyalty card

**Features:**
- Prepaid packages
- Stamp reward system
- Expiration handling
- Transaction logging

---

## 🔧 Supporting Modules (Create as Needed)

### Storage Module ⬜
- File upload service
- Image processing
- Public/private storage buckets

### Notifications Module ⬜
- In-app notifications
- Email notifications
- Push notifications (future)

### Reports Module ⬜
- Dashboard statistics
- Financial reports
- Analytics

---

## 📝 Implementation Order Recommendation

1. **Organizations Module** (Foundation for multi-tenancy)
2. **Users Module** (Complete user management)
3. **Customers Module** (Core business entity)
4. **Vehicles Module** (Linked to customers)
5. **Services Module** (Service definitions)
6. **Work Orders Module** (Core business logic)
7. **Invoices Module** (Revenue tracking)
8. **Payments Module** (Payment processing)
9. **Accounts Module** (Accounting foundation)
10. **Transactions Module** (Double-entry bookkeeping)
11. **Expenses Module** (Expense management)
12. **Loyalty Cards Module** (Loyalty system)

---

## 🎯 Current Status

**✅ Completed:**
- PostgreSQL setup and connection
- TypeORM configuration
- Auth Module (Registration, Login, JWT)

**🔄 In Progress:**
- None

**⬜ Next Up:**
- Organizations Module

---

## 📚 Notes

- All modules should use `@UseGuards(JwtAuthGuard)` for protected routes
- All entities should include `organizationId` for multi-tenancy
- Use soft deletes where appropriate (isDeleted flag)
- Implement proper error handling and validation
- Add pagination to list endpoints
- Use DTOs for all input/output
- Follow NestJS best practices for module structure

---

**Last Updated:** 2025-11-18  
**Current Phase:** Phase 1 - Core Foundation

