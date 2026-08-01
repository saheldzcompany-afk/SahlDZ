# نظام إدارة الطلبات - Orders Management System

## نظرة عامة
نظام متكامل لإدارة الطلبات في المطعم يشمل إنشاء الطلبات وتعديلها وتتبع حالتها وإدارتها من الاستلام حتى التسليم. يدعم الطلبات للمحطة والivery والديليفري.

## هيكل الباكند (Go)

```
backend/
├── internal/
│   ├── orders/
│   │   ├── handler.go        # معالجات HTTP
│   │   ├── service.go        # منطق الأعمال
│   │   ├── repository.go     # التعامل مع قاعدة البيانات
│   │   ├── models.go         # نماذج البيانات
│   │   └── dto.go            # كائنات النقل
│   ├── middleware/
│   │   ├── auth.go           # المصادقة
│   │   └── validation.go     # التحقق من صحة البيانات
│   └── database/
│       └── migrations/       # ترحيلات قاعدة البيانات
├── pkg/
│   ├── utils/
│   │   ├── response.go       # استجابة موحدة
│   │   └── errors.go         # أخطاء موحدة
│   └── validators/
│       └── order.go          # التحقق من صحة الطلب
└── main.go
```

## نقاط النهاية (API Endpoints)

### إنشاء طلب جديد
```
POST /api/v1/orders
Authorization: Bearer <token>

{
  "table_number": 5,
  "items": [
    {
      "menu_item_id": 1,
      "quantity": 2,
      "notes": "بدون بصل"
    },
    {
      "menu_item_id": 3,
      "quantity": 1,
      "notes": ""
    }
  ],
  "order_type": "dine_in",
  "customer_name": "أحمد",
  "customer_phone": "+213555123456"
}
```

### جلب جميع الطلبات
```
GET /api/v1/orders?status=pending&page=1&limit=20
Authorization: Bearer <token>
```

### جلب طلب محدد
```
GET /api/v1/orders/:id
Authorization: Bearer <token>
```

### تحديث حالة الطلب
```
PATCH /api/v1/orders/:id/status
Authorization: Bearer <token>

{
  "status": "preparing"
}
```

### تعديل الطلب
```
PUT /api/v1/orders/:id
Authorization: Bearer <token>

{
  "items": [...],
  "notes": "ملاحظات إضافية"
}
```

### إلغاء الطلب
```
DELETE /api/v1/orders/:id
Authorization: Bearer <token>

{
  "reason": "سبب الإلغاء"
}
```

### جلب طلبات الطاولة
```
GET /api/v1/orders/table/:table_number
Authorization: Bearer <token>
```

### حساب الطلب
```
POST /api/v1/orders/:id/calculate
Authorization: Bearer <token>

Response:
{
  "subtotal": 1500,
  "tax": 150,
  "total": 1650,
  "items": [...]
}
```

## قاعدة البيانات (Schema)

```sql
-- جدول الطلبات الرئيسي
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number SERIAL UNIQUE,
    table_number INTEGER,
    order_type VARCHAR(20) NOT NULL CHECK (order_type IN ('dine_in', 'takeaway', 'delivery')),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'confirmed', 'preparing', 'ready', 
        'served', 'completed', 'cancelled'
    )),
    customer_name VARCHAR(100),
    customer_phone VARCHAR(20),
    customer_address TEXT,
    notes TEXT,
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
    tax DECIMAL(10,2) NOT NULL DEFAULT 0,
    discount DECIMAL(10,2) NOT NULL DEFAULT 0,
    total DECIMAL(10,2) NOT NULL DEFAULT 0,
    payment_method VARCHAR(20) CHECK (payment_method IN ('cash', 'card', 'online')),
    payment_status VARCHAR(20) DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'refunded')),
    created_by UUID REFERENCES users(id),
    served_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- جدول عناصر الطلب
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id UUID NOT NULL REFERENCES menu_items(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN (
        'pending', 'preparing', 'ready', 'served', 'cancelled'
    )),
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول الإضافات
CREATE TABLE order_item_extras (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_item_id UUID NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
    extra_id UUID NOT NULL REFERENCES menu_extras(id),
    quantity INTEGER DEFAULT 1,
    price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- فهارس لتحسين الأداء
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_table ON orders(table_number);
CREATE INDEX idx_orders_created ON orders(created_at DESC);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_status ON order_items(status);
```

## مكونات الواجهة الأمامية (React/Next.js)

### المكونات الرئيسية
```
frontend/
├── components/
│   ├── orders/
│   │   ├── OrderForm.tsx          # نموذج إنشاء الطلب
│   │   ├── OrderList.tsx          # قائمة الطلبات
│   │   ├── OrderCard.tsx          # بطاقة عرض الطلب
│   │   ├── OrderDetails.tsx       # تفاصيل الطلب
│   │   ├── OrderStatusBadge.tsx   # شارة حالة الطلب
│   │   └── OrderActions.tsx       # أزرار الإجراءات
│   ├── menu/
│   │   ├── MenuItemCard.tsx       # بطاقة عنصر القائمة
│   │   └── MenuCategory.tsx       # فئة القائمة
│   └── common/
│       ├── Button.tsx
│       ├── Modal.tsx
│       └── LoadingSpinner.tsx
├── pages/
│   ├── orders/
│   │   ├── index.tsx              # صفحة الطلبات
│   │   ├── [id].tsx               # صفحة تفاصيل الطلب
│   │   └── new.tsx                # صفحة طلب جديد
│   └── api/
│       └── orders/                # API routes
└── hooks/
    ├── useOrders.ts               # هوك الطلبات
    └── useOrderStatus.ts          # هوك تتبع الحالة
```

## تدفق العمل

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  استلام الطلب  │──▶│  تأكيد الطلب  │──▶│  تحضير الطلب  │
│   (pending)   │    │ (confirmed)  │    │ (preparing)  │
└─────────────┘    └─────────────┘    └─────────────┘
                                              │
                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  اكتمال الطلب │◀──│  تقديم الطلب  │◀──│  جاهز للتقديم │
│ (completed)  │    │   (served)   │    │    (ready)   │
└─────────────┘    └─────────────┘    └─────────────┘
```

## قواعد العمل

### إنشاء الطلب
1. التحقق من صحة رقم الطاولة
2. التحقق من توفر العناصر في القائمة
3. حساب الأسعار والضرائب
4. توليد رقم الطلب
5. إرسال إشعار للمطبخ

### تحديث الحالة
1. لا يمكن التراجع عن حالة متقدمة
2. تحديث الحالة يُرسل إشعار للنظام
3. حالة `ready` تُخطر النادل
4. حالة `completed` تُغلق الطلب نهائياً

### إلغاء الطلب
1. فقط الطلبات في حالة `pending` أو `confirmed`
2. يجب ذكر سبب الإلغاء
3. إشعار بالإلغاء للمطبخ والنادل

## الأمان والصلاحيات

| الدور | الإنشاء | القراءة | التعديل | الإلغاء |
|-------|---------|---------|---------|---------|
| كاشير | ✓ | ✓ | ✓ | ✓ (pending) |
| نادل | ✓ | ✓ | ✓ | ✓ |
| شيف | ✗ | ✓ | ✓ (الحالة) | ✗ |
| مدير | ✓ | ✓ | ✓ | ✓ |
| ديلفري | ✗ | ✓ (مخصص) | ✗ | ✗ |
