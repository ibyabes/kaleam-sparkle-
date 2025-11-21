# Fix Technicians Not Showing in Work Order Creation Step 4

## Problem
When creating a new work order, in step 4 (Technician selection), the defined technicians do not appear.

## Root Cause
1. `useUsers()` hook was not receiving `organizationId`, so the query was disabled
2. `loadTechnicians()` was filtering by string `"technician"` instead of `UserRole.TECHNICIAN` enum
3. `loadTechnicians()` was only called in `handleNext()` when step === 3, which might be too early

## Solution Applied

### 1. Pass organizationId to useUsers Hook
```typescript
// Before:
const { data: usersData } = useUsers();

// After:
const { data: usersData } = useUsers(organizationId || undefined);
```

### 2. Add enabled check to useUsers Hook
Updated `src/hooks/useUsers.ts`:
- Added `enabled: Boolean(organizationId)`
- Added `refetchOnWindowFocus: true`
- Added `staleTime: 0`
- Added `gcTime: 0`
- Added `retry: 1`

### 3. Fix loadTechnicians Filter
```typescript
// Before:
.filter((u) => u.role === "technician" || u.roleEnum === "technician")

// After:
.filter((u) => u.isActive && u.role === UserRole.TECHNICIAN)
```

### 4. Add useEffect to Auto-load Technicians
Added `useEffect` hook to automatically load technicians when:
- Step === 4 (Technician selection step)
- `usersData` is available
- `organizationId` is available

```typescript
useEffect(() => {
  if (step === 4 && usersData && organizationId) {
    loadTechnicians();
  }
}, [step, usersData, organizationId]);
```

### 5. Improve UI
- Added empty state message when no technicians are found
- Added guidance to add technicians in Settings → Employees

### 6. Remove Supabase Dependency
- Removed Supabase import and usage from `loadCustomerLoyaltyCards`
- Now uses `loyaltyApi.getCustomerCards()` from NestJS API

## Testing Steps

1. **Login as Admin:**
   - Email: `dev@test.com`
   - Password: `123456`

2. **Create Technician User:**
   - Go to Settings → Employees
   - Click "Add Employee"
   - Fill in:
     - Name: `Test Technician`
     - Email: `tech@test.com`
     - Password: `123456`
     - Role: `Technician`
   - Click "Create"

3. **Create Work Order:**
   - Go to Work Orders → Create Work Order
   - Complete Step 1 (Customer)
   - Complete Step 2 (Service)
   - Complete Step 3 (Vehicle)
   - Go to Step 4 (Technician)

4. **Verify:**
   - ✅ Technicians should appear in Step 4
   - ✅ Console shows "Technicians loaded successfully: X technicians"
   - ✅ Network tab shows `GET /users?organizationId=...` with 200 status
   - ✅ Only active technicians with role `technician` are shown

## Notes

- Technicians must have:
  - `role === UserRole.TECHNICIAN` (not string "technician")
  - `isActive === true`
  - `organizationId` matching the logged-in user's organization
- If no technicians appear:
  1. Check Console for errors
  2. Verify `organizationId` is set in auth store
  3. Verify technicians exist in database with correct role
  4. Check Network tab for `/users` API call

