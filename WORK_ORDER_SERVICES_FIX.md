# إصلاح مشكلة عدم ظهور الخدمات في إنشاء أمر العمل

## المشكلة
عند إنشاء أمر عمل جديد، في الخطوة الثانية (اختيار الخدمة) لا تظهر الخدمات المعرفة في الشركة.

## السبب
في `WorkOrderCreate.tsx`:
- السطر 77: `const { data: servicesData } = useServices();` - لم يتم تمرير `organizationId`
- `useServices()` يتطلب `organizationId` لتفعيل الـ query (`enabled: Boolean(organizationId)`)
- بدون `organizationId`، الـ query لن يتم تنفيذه، و `servicesData` سيكون `undefined`
- في `loadServices()`، إذا كان `servicesData` هو `undefined`، فلن يتم تحميل أي خدمات

## الحل المطبق

### 1. تمرير organizationId إلى useServices
```typescript
// قبل:
const { data: servicesData } = useServices();

// بعد:
const { data: servicesData } = useServices(organizationId || undefined);
```

### 2. تحسين loadServices
- إضافة تحقق من `organizationId` قبل تحميل الخدمات
- إضافة logging لتتبع المشاكل
- إضافة رسالة واضحة عندما لا توجد خدمات
- إضافة معالجة أفضل للأخطاء

### 3. تحسين UI
- إضافة رسالة عندما لا توجد خدمات
- عرض رسالة توجيهية لإضافة خدمات من Settings

## التحقق من الإصلاح

1. **تسجيل الدخول:**
   - Email: `dev@test.com`
   - Password: `123456`

2. **إنشاء أمر عمل جديد:**
   - اذهب إلى Work Orders → Create Work Order
   - أكمل الخطوة الأولى (اختيار العميل)
   - اضغط "التالي"

3. **التحقق من الخطوة الثانية:**
   - ✅ يجب أن تظهر الخدمات المعرفة في الشركة
   - ✅ إذا لم تكن هناك خدمات، يجب أن تظهر رسالة واضحة
   - ✅ Console يعرض "Services loaded successfully: X services"

4. **إذا لم تظهر الخدمات:**
   - افتح Console في DevTools (F12)
   - تحقق من:
     - "OrganizationId is missing" - يعني أن `organizationId` غير موجود
     - "No services data available" - يعني أن الـ API لم يرجع بيانات
     - Network tab - تحقق من أن الطلب `GET /services` يعيد 200 مع بيانات

## ملاحظات

- تأكد من أن لديك خدمات معرّفة في Settings → Services
- تأكد من أن الخدمات مفعّلة (`isActive: true`)
- إذا استمرت المشكلة، تحقق من:
  1. `organizationId` موجود في auth store
  2. Backend يعمل على `http://localhost:3000`
  3. Network tab يعرض طلبات ناجحة للـ `/services` endpoint

