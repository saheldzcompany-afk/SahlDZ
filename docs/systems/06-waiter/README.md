# نظام النادل - Waiter System

## نظرة عامة
نظام رقمي متكامل للنادل يشمل إدارة الطاولات واستلام الطلبات وتتبع حالتها وتقديم الفواتير. يعمل على الأجهزة المحمولة أو الأجهزة اللوحية.

## هيكل الباكند (Go)

```
backend/
├── internal/
│   ├── waiter/
│   │   ├── handler.go            # معالجات HTTP
│   │   ├── service.go            # منطق الأعمال
│   │   ├── repository.go         # التعامل مع قاعدة البيانات
│   │   └── models.go             # نماذج البيانات
│   ├── tables/
│   │   ├── handler.go            # إدارة الطاولات
│   │   └── service.go            # منطق الطاولات
│   ├── orders/
│   │   └── service.go            # خدمة الطلبات
│   └── notifications/
│       └── service.go            # الإشعارات
├── pkg/
│   ├── notifications/
│   │   ├── firebase.go           # إشعارات Firebase
│   │   └── websocket.go          # WebSocket
│   └── scanner/
│       └── qr.go                 # ماسح QR Code
└── main.go
```

## نقاط النهاية (API Endpoints)

### جلب طاولات النادل
```
GET /api/v1/waiter/tables
Authorization: Bearer <token>

Response:
{
  "tables": [
    {
      "number": 1,
      "status": "occupied",
      "capacity": 4,
      "current_order": {
        "id": "uuid",
        "order_number": 42,
        "total": 1650,
        "items_count": 5,
        "created_at": "2024-01-15T10:30:00Z"
      },
      "assigned_waiter": "uuid"
    }
  ],
  "summary": {
    "total": 20,
    "available": 12,
    "occupied": 8
  }
}
```

### تحديث حالة الطاولة
```
PATCH /api/v1/waiter/tables/:number
Authorization: Bearer <token>

{
  "status": "available",
  "cleaning_required": true
}
```

### إنشاء طلب للطاولة
```
POST /api/v1/waiter/orders
Authorization: Bearer <token>

{
  "table_number": 5,
  "items": [
    {
      "menu_item_id": "uuid",
      "quantity": 2,
      "notes": "بدون بصل"
    }
  ],
  "notes": "عميل VIP"
}
```

### إضافة عناصر للطلب
```
POST /api/v1/waiter/orders/:id/items
Authorization: Bearer <token>

{
  "items": [
    {
      "menu_item_id": "uuid",
      "quantity": 1,
      "notes": ""
    }
  ]
}
```

### طلب مساعدة
```
POST /api/v1/waiter/assist
Authorization: Bearer <token>

{
  "table_number": 5,
  "type": "service",
  "message": "العميل يطلب الحساب"
}
```

### جلب الإشعارات
```
GET /api/v1/waiter/notifications
Authorization: Bearer <token>

Response:
{
  "notifications": [
    {
      "id": "uuid",
      "type": "order_ready",
      "message": "الطلب #42 جاهز",
      "table_number": 5,
      "read": false,
      "created_at": "2024-01-15T10:45:00Z"
    }
  ]
}
```

### تأكيد استلام الإشعار
```
PATCH /api/v1/waiter/notifications/:id
Authorization: Bearer <token>

{
  "read": true,
  "action_taken": true
}
```

### مسح QR Code للطاولة
```
POST /api/v1/waiter/scan
Authorization: Bearer <token>

{
  "qr_data": "TABLE-5",
  "action": "view_order"
}

Response:
{
  "table_number": 5,
  "status": "occupied",
  "current_order": { ... }
}
```

### طلب تقسيم الفاتورة
```
POST /api/v1/waiter/split
Authorization: Bearer <token>

{
  "order_id": "uuid",
  "split_type": "items",
  "splits": [
    {
      "items": ["item1", "item2"],
      "person_name": "أحمد"
    },
    {
      "items": ["item3", "item4"],
      "person_name": "محمد"
    }
  ]
}
```

## قاعدة البيانات (Schema)

```sql
-- جدول الطاولات
CREATE TABLE tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    number INTEGER UNIQUE NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 4,
    status VARCHAR(20) DEFAULT 'available' CHECK (status IN (
        'available', 'occupied', 'reserved', 'cleaning', 'maintenance'
    )),
    zone VARCHAR(50),
    qr_code TEXT,
    assigned_waiter UUID REFERENCES users(id),
    current_order_id UUID REFERENCES orders(id),
    last_occupied_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- جدول حجوزات الطاولات
CREATE TABLE table_reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_number INTEGER NOT NULL REFERENCES tables(number),
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20),
    reservation_time TIMESTAMP NOT NULL,
    party_size INTEGER NOT NULL,
    status VARCHAR(20) DEFAULT 'confirmed' CHECK (status IN (
        'pending', 'confirmed', 'seated', 'completed', 'cancelled'
    )),
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول منطقة الخدمة
CREATE TABLE service_zones (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    name_ar VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول طلبات المساعدة
CREATE TABLE service_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_number INTEGER NOT NULL REFERENCES tables(number),
    request_type VARCHAR(50) NOT NULL,
    message TEXT,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
    requested_by UUID REFERENCES users(id),
    handled_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    completed_at TIMESTAMP
);

-- فهارس
CREATE INDEX idx_tables_status ON tables(status);
CREATE INDEX idx_tables_waiter ON tables(assigned_waiter);
CREATE INDEX idx_reservations_time ON table_reservations(reservation_time);
CREATE INDEX idx_service_requests_status ON service_requests(status);
```

## مكونات الواجهة الأمامية

### المكونات الرئيسية
```
frontend/
├── components/
│   ├── waiter/
│   │   ├── TableGrid.tsx          # شبكة الطاولات
│   │   ├── TableCard.tsx          # بطاقة الطاولة
│   │   ├── TableStatus.tsx        # حالة الطاولة
│   │   ├── QuickOrder.tsx         # طلب سريع
│   │   ├── OrderTracker.tsx       # تتبع الطلب
│   │   ├── NotificationBell.tsx   # جرس الإشعارات
│   │   ├── ServiceRequest.tsx     # طلب مساعدة
│   │   └── BillSplitter.tsx       # تقسيم الفاتورة
│   ├── menu/
│   │   ├── MobileMenu.tsx         # قائمة الطعام للموبايل
│   │   └── CategoryGrid.tsx       # شبكة الفئات
│   └── common/
│       ├── QRScanner.tsx          # ماسح QR
│       └── MobileNav.tsx          # تنقل موبايل
├── pages/
│   └── waiter/
│       ├── index.tsx              # لوحة التحكم
│       ├── tables.tsx             # إدارة الطاولات
│       ├── order/[id].tsx         # تفاصيل الطلب
│       └── scan.tsx               # مسح QR
├── hooks/
│   ├── useTables.ts               # هوك الطاولات
│   ├── useWaiterOrders.ts         # هوك طلبات النادل
│   └── useNotifications.ts        # هوك الإشعارات
└── stores/
    └── waiterStore.ts             # إدارة الحالة
```

## تدفق العمل

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  استقبال      │──▶│  جلوس        │──▶│  استلام      │
│  العميل       │    │  العميل      │    │  الطلب        │
└─────────────┘    └─────────────┘    └─────────────┘
                                              │
                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  تقديم       │◀──│  تتبع       │◀──│  إرسال       │
│  الفاتورة    │    │  الحالة      │    │  الطلب        │
└─────────────┘    └─────────────┘    └─────────────┘
```

## إدارة الطاولات

### حالات الطاولة
```
┌──────────────┬─────────────────────────────────────┐
│    الحالة     │           الوصف                     │
├──────────────┼─────────────────────────────────────┤
│  available   │  الطاولة فارغة وجاهزة              │
│  occupied    │  الطاولة مشغولة بالعميل            │
│  reserved    │  الطاولة محجوزة مسبقاً             │
│  cleaning    │  الطاولة قيد التنظيف               │
│  maintenance │  الطاولة قيد الصيانة               │
└──────────────┴─────────────────────────────────────┘
```

### رموز الألوان
- **أخضر**: متاحة
- **أحمر**: مشغولة
- **أصفر**: محجوزة
- **رمادي**: تنظيف/صيانة

## الأجهزة المدعومة

| الجهاز | الاستخدام | المميزات |
|--------|----------|----------|
| موبايل | النادل الأساسي | سهولة التنقل |
| تابلت | النادل الاحتياطي | شاشة أكبر |
| سمارت ووتش | الإشعارات السريعة | تنبيه فوري |
