# إصلاح خطأ PGRST116 عند إنشاء موظف جديد

## المشكلة
عند إنشاء موظف جديد، يظهر الخطأ:
```json
{
  "code": "PGRST116",
  "details": "The result contains 0 rows",
  "hint": null,
  "message": "Cannot coerce the result to a single JSON object"
}
```

## السبب
الخطأ `PGRST116` يأتي من Supabase PostgREST، مما يعني أن هناك كود ما زال يحاول الوصول إلى Supabase بدلاً من NestJS API.

## الحل المطبق

### 1. إصلاح EmployeeManagement.tsx
- ✅ إزالة جميع استدعاءات Supabase
- ✅ استخدام `authApi.register()` لإنشاء الموظف
- ✅ استخدام `useAuthStore()` للحصول على `organizationId`
- ✅ إضافة تحقق من `organizationId` قبل إنشاء الموظف
- ✅ إضافة logging أفضل لتتبع الأخطاء

### 2. إصلاح تضارب الـ imports
- ✅ تغيير `User` من `lucide-react` إلى `UserIcon` لتجنب التضارب مع `User` type

### 3. تحسين معالجة الأخطاء
- ✅ إضافة فحص خاص لخطأ `PGRST116`
- ✅ عرض رسائل خطأ أوضح للمستخدم

## التحقق من organizationId

قبل إنشاء موظف جديد، يتم التحقق من:
1. وجود `organizationId` في `useAuthStore()`
2. أن `organizationId` ليس `null` أو `undefined`
3. تسجيل `organizationId` في console للتتبع

## خطوات الاختبار

1. **تسجيل الدخول:**
   - Email: `dev@test.com`
   - Password: `123456`

2. **التحقق من organizationId:**
   - افتح Console في DevTools
   - تأكد من أن `organizationId` موجود في auth store

3. **إنشاء موظف جديد:**
   - اذهب إلى Settings → Employees
   - اضغط "Add Employee"
   - املأ البيانات:
     - Name: `test employee`
     - Email: `user@test.com`
     - Password: `123456`
     - Role: `technician`
   - اضغط "Create"

4. **التحقق:**
   - ✅ Network tab يعرض `POST /auth/register` (وليس Supabase)
   - ✅ لا توجد أخطاء `PGRST116`
   - ✅ الموظف يظهر في القائمة
   - ✅ Console يعرض "Employee created successfully"

## إذا استمر الخطأ

1. **تحقق من Console:**
   - ابحث عن رسائل الخطأ
   - تحقق من قيمة `organizationId`

2. **تحقق من Network Tab:**
   - تأكد من أن الطلب يذهب إلى `http://localhost:3000/auth/register`
   - وليس إلى Supabase URL

3. **تحقق من Backend:**
   - تأكد من أن Backend يعمل على `http://localhost:3000`
   - تحقق من logs الـ backend

4. **إعادة تسجيل الدخول:**
   - سجل الخروج ثم سجل الدخول مرة أخرى
   - هذا يضمن تحميل `organizationId` بشكل صحيح

## ملاحظات

- الخطأ `PGRST116` يعني أن هناك كود ما زال يحاول الوصول إلى Supabase
- تأكد من أن جميع المكونات تستخدم NestJS API وليس Supabase
- إذا ظهر الخطأ، تحقق من Console وNetwork Tab لتحديد مصدر المشكلة

