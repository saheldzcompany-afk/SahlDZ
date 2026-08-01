# نظام الكاشير ونقاط البيع - POS/Cashier System

## نظرة عامة
نظام نقطة بيع متكامل للمطعم يشمل إدارة الطلبات والدفع وإصدار الفواتير وإدارة الخزينة. يدعم طرق الدفع المتعددة ويوفر تقارير مبيعات لحظية.

## هيكل الباكند (Go)

```
backend/
├── internal/
│   ├── cashier/
│   │   ├── handler.go            # معالجات HTTP
│   │   ├── service.go            # منطق الأعمال
│   │   ├── repository.go         # التعامل مع قاعدة البيانات
│   │   ├── models.go             # نماذج البيانات
│   │   └── receipt.go            # إعداد الفواتير
│   ├── payments/
│   │   ├── handler.go            # معالجات الدفع
│   │   ├── service.go            # منطق الدفع
│   │   └── models.go             # نماذج الدفع
│   ├── orders/
│   │   └── service.go            # خدمة الطلبات
│   └── reports/
│       └── service.go            # خدمة التقارير
├── pkg/
│   ├── receipt/
│   │   ├── generator.go          # مولد الفواتير
│   │   └── printer.go            # طباعة الفواتير
│   └── calculator/
│       └── tax.go                # حساب الضرائب
└── main.go
```

## نقاط النهاية (API Endpoints)

### جلب طلبات الكاشير
```
GET /api/v1/cashier/orders?status=pending_payment&page=1
Authorization: Bearer <token>

Response:
{
  "orders": [...],
  "summary": {
    "pending_payment": 5,
    "total_amount": 15000
  }
}
```

### معالجة الدفع
```
POST /api/v1/cashier/payments
Authorization: Bearer <token>

{
  "order_id": "uuid",
  "payment_method": "cash",
  "amount": 1650,
  "amount_paid": 2000,
  "change": 350,
  "tip": 50
}
```

### دفع جزئي
```
POST /api/v1/cashier/payments/partial
Authorization: Bearer <token>

{
  "order_id": "uuid",
  "amount": 500,
  "payment_method": "cash"
}
```

### إصدار فاتورة
```
POST /api/v1/cashier/receipts
Authorization: Bearer <token>

{
  "order_id": "uuid",
  "print": true,
  "email": "customer@example.com"
}
```

### جلب حالة الخزينة
```
GET /api/v1/cashier/register
Authorization: Bearer <token>

Response:
{
  "register_id": "uuid",
  "opening_balance": 5000,
  "current_balance": 12500,
  "total_sales": 7500,
  "total_cash": 5000,
  "total_card": 2500,
  "opened_at": "2024-01-15T08:00:00Z"
}
```

### فتح الخزينة
```
POST /api/v1/cashier/register/open
Authorization: Bearer <token>

{
  "opening_balance": 5000,
  "notes": "بداية الدورة"
}
```

### إغلاق الخزينة
```
POST /api/v1/cashier/register/close
Authorization: Bearer <token>

{
  "counted_balance": 12450,
  "notes": "نهاية الدورة"
}
```

### تقرير المبيعات اليومية
```
GET /api/v1/cashier/reports/daily?date=2024-01-15
Authorization: Bearer <token>

Response:
{
  "date": "2024-01-15",
  "total_orders": 45,
  "total_sales": 45000,
  "total_tax": 4500,
  "payment_methods": {
    "cash": 30000,
    "card": 12000,
    "online": 3000
  },
  "top_items": [...]
}
```

### خصم/تقليل مبلغ
```
POST /api/v1/cashier/discounts
Authorization: Bearer <token>

{
  "order_id": "uuid",
  "type": "percentage",
  "value": 10,
  "reason": "عميل VIP"
}
```

## قاعدة البيانات (Schema)

```sql
-- جدول المدفوعات
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id),
    payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('cash', 'card', 'online')),
    amount DECIMAL(10,2) NOT NULL,
    amount_paid DECIMAL(10,2) NOT NULL,
    change_amount DECIMAL(10,2) DEFAULT 0,
    tip DECIMAL(10,2) DEFAULT 0,
    status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'refunded')),
    processed_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول الخزائن
CREATE TABLE cash_registers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    register_number SERIAL UNIQUE,
    opening_balance DECIMAL(10,2) NOT NULL,
    closing_balance DECIMAL(10,2),
    expected_balance DECIMAL(10,2),
    difference DECIMAL(10,2),
    status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'closed')),
    opened_by UUID REFERENCES users(id),
    closed_by UUID REFERENCES users(id),
    opened_at TIMESTAMP DEFAULT NOW(),
    closed_at TIMESTAMP
);

-- جدول حركات الخزينة
CREATE TABLE register_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    register_id UUID NOT NULL REFERENCES cash_registers(id),
    type VARCHAR(20) NOT NULL CHECK (type IN ('sale', 'refund', 'withdrawal', 'deposit')),
    amount DECIMAL(10,2) NOT NULL,
    description TEXT,
    reference_id UUID,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول الفواتير
CREATE TABLE receipts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_number SERIAL UNIQUE,
    order_id UUID NOT NULL REFERENCES orders(id),
    payment_id UUID REFERENCES payments(id),
    receipt_data JSONB NOT NULL,
    printed BOOLEAN DEFAULT false,
    emailed BOOLEAN DEFAULT false,
    email_address VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول الخصومات
CREATE TABLE discounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id),
    type VARCHAR(20) NOT NULL CHECK (type IN ('percentage', 'fixed')),
    value DECIMAL(10,2) NOT NULL,
    final_amount DECIMAL(10,2) NOT NULL,
    reason TEXT,
    applied_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- فهارس
CREATE INDEX idx_payments_order ON payments(order_id);
CREATE INDEX idx_payments_date ON payments(created_at);
CREATE INDEX idx_cash_registers_status ON cash_registers(status);
CREATE INDEX idx_register_transactions_register ON register_transactions(register_id);
```

## مكونات الواجهة الأمامية

### المكونات الرئيسية
```
frontend/
├── components/
│   ├── cashier/
│   │   ├── POSMain.tsx            # الواجهة الرئيسية للبيع
│   │   ├── OrderSummary.tsx       # ملخص الطلب
│   │   ├── PaymentModal.tsx       # نافذة الدفع
│   │   ├── CashRegister.tsx       # إدارة الخزينة
│   │   ├── ReceiptPreview.tsx     # معاينة الفاتورة
│   │   ├── QuickActions.tsx       # أزرار سريعة
│   │   ├── CustomerInfo.tsx       # معلومات العميل
│   │   └── DiscountModal.tsx      # نافذة الخصم
│   ├── receipt/
│   │   ├── ThermalReceipt.tsx     # فاتورة حرارية
│   │   └── A4Receipt.tsx          # فاتورة A4
│   └── reports/
│       ├── DailyReport.tsx        # التقرير اليومي
│       └── SalesChart.tsx         # رسم بياني للمبيعات
├── pages/
│   └── cashier/
│       ├── index.tsx              # صفحة الكاشير
│       ├── register.tsx           # صفحة الخزينة
│       └── reports.tsx            # صفحة التقارير
└── hooks/
    ├── usePOS.ts                  # هوك نقطة البيع
    ├── usePayment.ts              # هوك الدفع
    └── useCashRegister.ts         # هوك الخزينة
```

## تدفق العمل

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  استلام الطلب  │──▶│  مراجعة       │──▶│  اختيار طريقة │
│  من الطاولة    │    │  الطلب        │    │  الدفع        │
└─────────────┘    └─────────────┘    └─────────────┘
                                              │
                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  تسجيل       │◀──│  طباعة       │◀──│  تأكيد       │
│  المدفوعات   │    │  الفاتورة    │    │  الدفع        │
└─────────────┘    └─────────────┘    └─────────────┘
```

## حساب الفاتورة

```
المجموع الفرعي:     1,500 دج
+ ضريبة (10%):       150 دج
- خصم (10%):        -150 دج
= المجموع النهائي:  1,500 دج

المدفوع:            2,000 دج
المتبقي:              500 دج
```

## إدارة الخزينة

### فتح الخزينة
1. إدخال المبلغ الافتتاحي
2. تأكيد الفتح
3. تسجيل وقت الفتح

### أثناء العمل
- تسجيل كل عملية بيع
- تسجيل المرتجعات
- تسجيل السحوبات والإيداعات

### إغلاق الخزينة
1. عد النقدية فعلياً
2. مقارنة مع المتوقع
3. تسجيل الفرق إن وجد
4. إغلاق الخزينة

## أنواع الفواتير

| النوع | الاستخدام |
|-------|----------|
| حرارية | للعميل |
| A4 | للسجل |
| رقمية | للإيميل |
| مفصلة | للمدير |
