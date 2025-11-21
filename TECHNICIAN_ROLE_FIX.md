# Fix Technician Role Assignment and Update

## Problem
When creating or updating employees, the role was not being saved correctly in the database. Specifically:
1. When creating a new employee within an organization, the system was ignoring the requested role and always assigning "manager"
2. When updating an employee's role, `roleEnum` and `roleId` were not being updated in the database

## Root Cause

### Issue 1: Registration ignores requested role
In `auth.service.ts`, when creating a user with `organizationId`:
- First user → always `admin` (correct)
- Subsequent users → always `manager` (WRONG - should use requested role)

### Issue 2: Update doesn't sync roleEnum/roleId
In `users.service.ts`, when updating a user's role:
- Only `role` field was updated via `Object.assign()`
- `roleEnum` and `roleId` were not updated
- No sync with the `roles` table

## Solution Applied

### 1. Fixed Role Assignment in Registration (`auth.service.ts`)

**Before:**
```typescript
if (organizationId) {
  if (orgUserCount === 0) {
    roleEnum = UserRole.ADMIN;
  } else {
    roleEnum = UserRole.MANAGER; // Always manager, ignores requested role!
  }
}
```

**After:**
```typescript
if (organizationId) {
  if (orgUserCount === 0) {
    roleEnum = UserRole.ADMIN;
  } else {
    // Use requested role or default to manager
    if (role) {
      const requestedRoleName = role === UserRole.ADMIN ? 'admin' :
                               role === UserRole.MANAGER ? 'manager' :
                               role === UserRole.TECHNICIAN ? 'technician' :
                               role === UserRole.CASHIER ? 'cashier' : 'manager';
      assignedRole = await this.permissionsService.getRoleByName(requestedRoleName);
      roleEnum = role;
    } else {
      roleEnum = UserRole.MANAGER; // Default if no role specified
    }
  }
}
```

### 2. Fixed Role Update in Users Service (`users.service.ts`)

**Before:**
```typescript
Object.assign(user, updateUserDto);
return this.userRepository.save(user);
```

**After:**
```typescript
// If role is being updated, update roleEnum and roleId
if (updateUserDto.role !== undefined) {
  const roleEnum = updateUserDto.role as UserRole;
  const roleName = roleEnum === UserRole.ADMIN ? 'admin' :
                  roleEnum === UserRole.MANAGER ? 'manager' :
                  roleEnum === UserRole.TECHNICIAN ? 'technician' :
                  roleEnum === UserRole.CASHIER ? 'cashier' : null;

  if (roleName) {
    const role = await this.permissionsService.getRoleByName(roleName);
    if (role) {
      user.roleId = role.id;
      user.roleEnum = roleEnum;
    }
  }
}

// Update other fields explicitly
if (updateUserDto.fullName !== undefined) user.fullName = updateUserDto.fullName;
if (updateUserDto.email !== undefined) user.email = updateUserDto.email.toLowerCase().trim();
// ...
```

### 3. Added PermissionsService to UsersModule

```typescript
// users.module.ts
import { forwardRef } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    forwardRef(() => AuthModule), // Import AuthModule to access PermissionsService
  ],
  // ...
})
```

## Testing Steps

### Test 1: Create Technician Employee

1. **Login as Admin:**
   - Email: `dev@test.com`
   - Password: `123456`

2. **Create New Employee:**
   - Go to Settings → Employees
   - Click "Add Employee"
   - Fill in:
     - Name: `Test Technician`
     - Email: `tech@test.com`
     - Password: `123456`
     - Role: `Technician`
   - Click "Create"

3. **Verify Database:**
   ```sql
   SELECT id, full_name, email, role_enum, role_id, organization_id, is_active 
   FROM users 
   WHERE email = 'tech@test.com';
   ```
   Expected:
   - `role_enum` = `'technician'`
   - `role_id` = UUID of technician role
   - `organization_id` = organization ID
   - `is_active` = `true`

4. **Verify in Work Order Creation:**
   - Go to Work Orders → Create Work Order
   - Complete steps 1-3
   - Go to Step 4 (Technician)
   - ✅ Technician should appear in the list

### Test 2: Update Employee Role

1. **Update Existing Employee:**
   - Go to Settings → Employees
   - Click edit on an existing employee
   - Change role from `Manager` to `Technician`
   - Click "Save"

2. **Verify Database:**
   ```sql
   SELECT id, full_name, email, role_enum, role_id 
   FROM users 
   WHERE email = '<employee-email>';
   ```
   Expected:
   - `role_enum` = `'technician'` (updated)
   - `role_id` = UUID of technician role (updated)

3. **Verify in Work Order Creation:**
   - Go to Work Orders → Create Work Order
   - Complete steps 1-3
   - Go to Step 4 (Technician)
   - ✅ Updated technician should appear in the list

## Files Modified

1. `kaleam-backend/api/src/auth/auth.service.ts`
   - Fixed role assignment to use requested role for subsequent users

2. `kaleam-backend/api/src/users/users.service.ts`
   - Added explicit role update logic
   - Sync `roleEnum` and `roleId` when role changes
   - Import `PermissionsService` and `UserRole`

3. `kaleam-backend/api/src/users/users.module.ts`
   - Import `AuthModule` to access `PermissionsService`

## Notes

- **Role Assignment Rules:**
  - First user in organization → Always `admin` (cannot be changed)
  - Subsequent users → Use requested role from Frontend
  - If no role specified → Default to `manager`

- **Role Update Rules:**
  - Only admin/manager can update other users' roles
  - When role is updated, both `roleEnum` and `roleId` must be updated
  - Role must exist in `roles` table (via `PermissionsService`)

- **Database Consistency:**
  - `role_enum`: String enum value (`'admin'`, `'manager'`, `'technician'`, `'cashier'`)
  - `role_id`: UUID reference to `roles` table
  - Both must be in sync at all times

