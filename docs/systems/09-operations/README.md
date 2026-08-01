# نظام العمليات - Operations Management

## نظرة عامة
نظام متكامل لإدارة عمليات المطعم تشمل إدارة المخزون والموردين والموظفين والمصروفات. يوفر تتبع شامل وتحكم كامل في الموارد.

## هيكل الباكند (Go)

```
backend/
├── internal/
│   ├── inventory/
│   │   ├── handler.go            # معالجات المخزون
│   │   ├── service.go            # منطق المخزون
│   │   ├── repository.go         # التعامل مع قاعدة البيانات
│   │   └── models.go             # نماذج المخزون
│   ├── suppliers/
│   │   ├── handler.go            # إدارة الموردين
│   │   ├── service.go            # منطق الموردين
│   │   └── models.go             # نماذج الموردين
│   ├── employees/
│   │   ├── handler.go            # إدارة الموظفين
│   │   ├── service.go            # منطق الموظفين
│   │   └── models.go             # نماذج الموظفين
│   ├── expenses/
│   │   ├── handler.go            # المصروفات
│   │   ├── service.go            # منطق المصروفات
│   │   └── models.go             # نماذج المصروفات
│   └── procurement/
│       ├── handler.go            # المشتريات
│       ├── service.go            # منطق المشتريات
│       └── models.go             # نماذج المشتريات
├── pkg/
│   ├── barcode/
│   │   └── generator.go          # مولد الباركود
│   ├── alerts/
│   │   └── threshold.go          # تنبيهات الحدود
│   └── reports/
│       └── inventory.go          # تقارير المخزون
└── main.go
```

## 1. إدارة المخزون (Inventory Management)

### نقاط النهاية
```
# جلب عناصر المخزون
GET /api/v1/inventory/items?category=meat&low_stock=true

# إضافة عنصر مخزون
POST /api/v1/inventory/items

# تحديث الكمية
PATCH /api/v1/inventory/items/:id/stock

# تسجيل حركة مخزون
POST /api/v1/inventory/transactions

# جلب تنبيهات المخزون
GET /api/v1/inventory/alerts

# تقرير المخزون
GET /api/v1/inventory/reports
```

### نموذج البيانات
```sql
-- جدول عناصر المخزون
CREATE TABLE inventory_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    name_ar VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    current_quantity DECIMAL(10,2) DEFAULT 0,
    minimum_quantity DECIMAL(10,2) DEFAULT 0,
    maximum_quantity DECIMAL(10,2),
    cost_price DECIMAL(10,2) NOT NULL,
    supplier_id UUID REFERENCES suppliers(id),
    barcode VARCHAR(50) UNIQUE,
    expiry_date DATE,
    storage_location VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- جدول حركات المخزون
CREATE TABLE inventory_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES inventory_items(id),
    transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN (
        'purchase', 'usage', 'waste', 'adjustment', 'transfer'
    )),
    quantity DECIMAL(10,2) NOT NULL,
    unit_cost DECIMAL(10,2),
    reference_id UUID,
    notes TEXT,
    performed_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول تنبيهات المخزون
CREATE TABLE inventory_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES inventory_items(id),
    alert_type VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    is_resolved BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    resolved_at TIMESTAMP
);
```

## 2. إدارة الموردين (Supplier Management)

### نقاط النهاية
```
# جلب الموردين
GET /api/v1/suppliers

# إضافة مورد
POST /api/v1/suppliers

# تعديل مورد
PUT /api/v1/suppliers/:id

# طلب توريد
POST /api/v1/suppliers/:id/orders

# سجل التوريدات
GET /api/v1/suppliers/:id/orders/history

# تقييم المورد
POST /api/v1/suppliers/:id/rating
```

### نموذج البيانات
```sql
-- جدول الموردين
CREATE TABLE suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name VARCHAR(200) NOT NULL,
    contact_person VARCHAR(100),
    phone VARCHAR(20),
    email VARCHAR(255),
    address TEXT,
    tax_number VARCHAR(50),
    payment_terms VARCHAR(100),
    rating DECIMAL(3,2) DEFAULT 5.0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- جدول طلبات التوريد
CREATE TABLE supplier_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES suppliers(id),
    order_number SERIAL UNIQUE,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN (
        'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'
    )),
    total_amount DECIMAL(10,2) NOT NULL,
    expected_delivery DATE,
    actual_delivery DATE,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول عناصر طلب التوريد
CREATE TABLE supplier_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES supplier_orders(id),
    inventory_item_id UUID NOT NULL REFERENCES inventory_items(id),
    quantity DECIMAL(10,2) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);
```

## 3. إدارة الموظفين (Employee Management)

### نقاط النهاية
```
# جلب الموظفين
GET /api/v1/employees?role=waiter&status=active

# إضافة موظف
POST /api/v1/employees

# تعديل بيانات موظف
PUT /api/v1/employees/:id

# جلب جدول العمل
GET /api/v1/employees/schedule?week=2024-01-15

# إنشاء جدول عمل
POST /api/v1/employees/schedule

# تسجيل الحضور
POST /api/v1/employees/:id/attendance

# تقرير الحضور
GET /api/v1/employees/attendance/report

# رواتب الموظفين
GET /api/v1/employees/payroll?month=2024-01
```

### نموذج البيانات
```sql
-- جدول الموظفين
CREATE TABLE employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    employee_number SERIAL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(255),
    position VARCHAR(50) NOT NULL,
    department VARCHAR(50),
    hire_date DATE NOT NULL,
    salary DECIMAL(10,2),
    hourly_rate DECIMAL(10,2),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- جدول جدول العمل
CREATE TABLE work_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id),
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    break_minutes INTEGER DEFAULT 60,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول الحضور
CREATE TABLE attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id),
    date DATE NOT NULL,
    clock_in TIMESTAMP,
    clock_out TIMESTAMP,
    status VARCHAR(20) DEFAULT 'present' CHECK (status IN (
        'present', 'absent', 'late', 'half_day', 'leave'
    )),
    overtime_hours DECIMAL(4,2) DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول الرواتب
CREATE TABLE payroll (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id),
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    base_salary DECIMAL(10,2) NOT NULL,
    overtime_pay DECIMAL(10,2) DEFAULT 0,
    bonuses DECIMAL(10,2) DEFAULT 0,
    deductions DECIMAL(10,2) DEFAULT 0,
    net_salary DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN (
        'pending', 'processed', 'paid'
    )),
    paid_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);
```

## 4. إدارة المصروفات (Expense Management)

### نقاط النهاية
```
# جلب المصروفات
GET /api/v1/expenses?category=utilities&start=2024-01-01&end=2024-01-31

# إضافة مصروف
POST /api/v1/expenses

# تعديل مصروف
PUT /api/v1/expenses/:id

# حذف مصروف
DELETE /api/v1/expenses/:id

# تصنيفات المصروفات
GET /api/v1/expenses/categories

# تقرير المصروفات
GET /api/v1/expenses/reports?period=monthly
```

### نموذج البيانات
```sql
-- جدول المصروفات
CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category VARCHAR(50) NOT NULL,
    subcategory VARCHAR(50),
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method VARCHAR(20) NOT NULL,
    receipt_number VARCHAR(50),
    receipt_image TEXT,
    vendor VARCHAR(200),
    expense_date DATE NOT NULL,
    is_recurring BOOLEAN DEFAULT false,
    recurring_frequency VARCHAR(20),
    approved_by UUID REFERENCES users(id),
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول تصنيفات المصروفات
CREATE TABLE expense_categories (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    name_ar VARCHAR(100) NOT NULL,
    parent_id VARCHAR(50),
    budget_limit DECIMAL(10,2),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);
```

## 5. إدارة المشتريات (Procurement)

### نقاط النهاية
```
# طلب شراء
POST /api/v1/procurement/requisitions

# اعتماد طلب الشراء
PATCH /api/v1/procurement/requisitions/:id/approve

# أمر شراء
POST /api/v1/procurement/orders

# استلام المشتريات
POST /api/v1/procurement/orders/:id/receive

# مقارنة الأسعار
POST /api/v1/procurement/compare-prices
```

### نموذج البيانات
```sql
-- جدول طلبات الشراء
CREATE TABLE purchase_requisitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requisition_number SERIAL UNIQUE,
    department VARCHAR(50) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN (
        'pending', 'approved', 'rejected', 'ordered'
    )),
    total_estimated_cost DECIMAL(10,2),
    priority VARCHAR(20) DEFAULT 'normal',
    notes TEXT,
    requested_by UUID REFERENCES users(id),
    approved_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول أمر الشراء
CREATE TABLE purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number SERIAL UNIQUE,
    supplier_id UUID NOT NULL REFERENCES suppliers(id),
    requisition_id UUID REFERENCES purchase_requisitions(id),
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN (
        'draft', 'sent', 'confirmed', 'shipped', 'received', 'cancelled'
    )),
    total_amount DECIMAL(10,2) NOT NULL,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    shipping_cost DECIMAL(10,2) DEFAULT 0,
    expected_delivery DATE,
    actual_delivery DATE,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول عناصر أمر الشراء
CREATE TABLE purchase_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES purchase_orders(id),
    inventory_item_id UUID NOT NULL REFERENCES inventory_items(id),
    quantity DECIMAL(10,2) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    received_quantity DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);
```

## مكونات الواجهة الأمامية

### المكونات الرئيسية
```
frontend/
├── components/
│   ├── inventory/
│   │   ├── InventoryList.tsx       # قائمة المخزون
│   │   ├── InventoryItem.tsx       # عنصر المخزون
│   │   ├── StockAdjustment.tsx     # تعديل المخزون
│   │   ├── InventoryAlerts.tsx     # تنبيهات المخزون
│   │   ├── BarcodeScanner.tsx      # ماسح الباركود
│   │   └── ExpiryTracker.tsx       # تتبع انتهاء الصلاحية
│   ├── suppliers/
│   │   ├── SupplierList.tsx        # قائمة الموردين
│   │   ├── SupplierForm.tsx        # نموذج المورد
│   │   ├── SupplierOrders.tsx      # طلبات التوريد
│   │   └── SupplierRating.tsx      # تقييم المورد
│   ├── employees/
│   │   ├── EmployeeList.tsx        # قائمة الموظفين
│   │   ├── EmployeeForm.tsx        # نموذج الموظف
│   │   ├── WorkSchedule.tsx        # جدول العمل
│   │   ├── AttendanceTracker.tsx   # تتبع الحضور
│   │   └── PayrollView.tsx         # عرض الرواتب
│   ├── expenses/
│   │   ├── ExpenseList.tsx         # قائمة المصروفات
│   │   ├── ExpenseForm.tsx         # نموذج المصروف
│   │   ├── ExpenseCategories.tsx   # تصنيفات المصروفات
│   │   └── BudgetTracker.tsx       # تتبع الميزانية
│   └── procurement/
│       ├── RequisitionForm.tsx     # طلب الشراء
│       ├── PurchaseOrder.tsx       # أمر الشراء
│       └── PriceComparison.tsx     # مقارنة الأسعار
├── pages/
│   └── operations/
│       ├── inventory.tsx           # صفحة المخزون
│       ├── suppliers.tsx           # صفحة الموردين
│       ├── employees.tsx           # صفحة الموظفين
│       ├── expenses.tsx            # صفحة المصروفات
│       └── procurement.tsx         # صفحة المشتريات
└── hooks/
    ├── useInventory.ts             # هوك المخزون
    ├── useSuppliers.ts             # هوك الموردين
    ├── useEmployees.ts             # هوك الموظفين
    └── useExpenses.ts              # هوك المصروفات
```

## تدفق العمل

```
┌─────────────────────────────────────────────────────────┐
│                    تدفق المشتريات                        │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐
│  │ تنبيه   │──▶│ طلب     │──▶│ اعتماد  │──▶│ طلب     │
│  │ مخزون   │    │ شراء    │    │         │    │ توريد   │
│  └─────────┘    └─────────┘    └─────────┘    └─────────┘
│                                                         │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐
│  │ تحديث   │◀──│ استلام   │◀──│ شحن     │◀──│ تأكيد   │
│  │ مخزون   │    │         │    │         │    │ المورد  │
│  └─────────┘    └─────────┘    └─────────┘    └─────────┘
│                                                         │
└─────────────────────────────────────────────────────────┘
```

## تنبيهات المخزون

### أنواع التنبيهات
| التنبيه | الشرط | الإجراء |
|---------|-------|---------|
| نقص المخزون | الكمية < الحد الأدنى | طلب توريد عاجل |
| انتهاء الصلاحية | قبل 7 أيام | استخدام أو تخلص |
| ارتفاع المخزون | الكمية > الحد الأقصى | تقليل الطلبات |
| سعر مرتفع | السعر > المتوسط | بحث عن بديل |

## تقارير العمليات

| التقرير | المحتوى | التردد |
|---------|---------|--------|
| جرد المخزون | كميات وقيم المخزون | أسبوعي |
| حركات المخزون | سجل الاستلام والاستهلاك | يومي |
| أداء الموردين | التزام وجودة التوريد | شهري |
| الحضور والانصراف | سجل حضور الموظفين | يومي |
| الرواتب | ملخص الرواتب | شهري |
| المصروفات | تفصيل المصروفات | شهري |
