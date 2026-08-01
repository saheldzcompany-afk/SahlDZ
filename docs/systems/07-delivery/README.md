# نظام الديليفري - Delivery Management System

## نظرة عامة
نظام متكامل لإدارة خدمة التوصيل يشمل استلام الطلبات وتتبع السائقين وجدولة التوصيل وإدارة المناطق. يدعم التتبع اللحظي للطلبات.

## هيكل الباكند (Go)

```
backend/
├── internal/
│   ├── delivery/
│   │   ├── handler.go            # معالجات HTTP
│   │   ├── service.go            # منطق الأعمال
│   │   ├── repository.go         # التعامل مع قاعدة البيانات
│   │   ├── models.go             # نماذج البيانات
│   │   └── tracker.go            # تتبع السائقين
│   ├── drivers/
│   │   ├── handler.go            # إدارة السائقين
│   │   ├── service.go            # منطق السائقين
│   │   └── models.go             # نماذج السائقين
│   ├── orders/
│   │   └── service.go            # خدمة الطلبات
│   └── zones/
│       └── service.go            # إدارة المناطق
├── pkg/
│   ├── gps/
│   │   ├── location.go           # تحديد الموقع
│   │   └── distance.go           # حساب المسافة
│   ├── maps/
│   │   └── directions.go         # الاتجاهات
│   └── notifications/
│       └── push.go               # الإشعارات الفورية
└── main.go
```

## نقاط النهاية (API Endpoints)

### جلب طلبات التوصيل
```
GET /api/v1/delivery/orders?status=pending&page=1
Authorization: Bearer <token>

Response:
{
  "orders": [
    {
      "id": "uuid",
      "order_number": 105,
      "customer_name": "أحمد",
      "customer_phone": "+213555123456",
      "address": "شارع الحرية، الجزائر",
      "latitude": 36.7538,
      "longitude": 3.0588,
      "status": "pending",
      "total": 2500,
      "distance_km": 3.5,
      "estimated_time": "20:00",
      "created_at": "2024-01-15T18:00:00Z"
    }
  ],
  "summary": {
    "pending": 5,
    "assigned": 3,
    "in_transit": 2
  }
}
```

### تعيين السائق
```
POST /api/v1/delivery/assign
Authorization: Bearer <token>

{
  "order_id": "uuid",
  "driver_id": "uuid"
}
```

### تحديث حالة التوصيل
```
PATCH /api/v1/delivery/orders/:id/status
Authorization: Bearer <token>

{
  "status": "in_transit",
  "location": {
    "latitude": 36.7538,
    "longitude": 3.0588
  }
}
```

### تحديث موقع السائق
```
POST /api/v1/delivery/drivers/:id/location
Authorization: Bearer <token>

{
  "latitude": 36.7538,
  "longitude": 3.0588,
  "speed": 30,
  "heading": 180
}
```

### تأكيد التوصيل
```
PATCH /api/v1/delivery/orders/:id/complete
Authorization: Bearer <token>

{
  "proof_photo": "base64_image",
  "signature": "base64_signature",
  "notes": "تم التسليم للعامل"
}
```

### جلب سائقين متاحين
```
GET /api/v1/delivery/drivers/available
Authorization: Bearer <token>

Response:
{
  "drivers": [
    {
      "id": "uuid",
      "name": "محمد",
      "phone": "+213555789012",
      "current_location": {
        "latitude": 36.7538,
        "longitude": 3.0588
      },
      "rating": 4.8,
      "total_deliveries": 150,
      "is_available": true
    }
  ]
}
```

### جلب مناطق التوصيل
```
GET /api/v1/delivery/zones
Authorization: Bearer <token>

Response:
{
  "zones": [
    {
      "id": "zone1",
      "name": "وسط المدينة",
      "delivery_fee": 200,
      "min_order": 1000,
      "estimated_time": "30",
      "polygon": [...]
    }
  ]
}
```

### حساب رسوم التوصيل
```
POST /api/v1/delivery/calculate-fee
Authorization: Bearer <token>

{
  "address": "شارع الحرية، الجزائر",
  "latitude": 36.7538,
  "longitude": 3.0588,
  "order_total": 2500
}

Response:
{
  "delivery_fee": 200,
  "estimated_time": "30 دقيقة",
  "zone": "وسط المدينة"
}
```

### جلب تتبع الطلب
```
GET /api/v1/delivery/orders/:id/track
Authorization: Bearer <token>

Response:
{
  "order_id": "uuid",
  "driver": {
    "name": "محمد",
    "phone": "+213555789012",
    "location": {
      "latitude": 36.7538,
      "longitude": 3.0588
    }
  },
  "status_history": [
    {
      "status": "assigned",
      "timestamp": "2024-01-15T18:05:00Z"
    },
    {
      "status": "picked_up",
      "timestamp": "2024-01-15T18:15:00Z"
    },
    {
      "status": "in_transit",
      "timestamp": "2024-01-15T18:20:00Z"
    }
  ],
  "estimated_arrival": "2024-01-15T18:40:00Z"
}
```

## قاعدة البيانات (Schema)

```sql
-- جدول السائقين
CREATE TABLE drivers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    vehicle_type VARCHAR(50) NOT NULL,
    vehicle_plate VARCHAR(20),
    license_number VARCHAR(50),
    is_available BOOLEAN DEFAULT true,
    is_online BOOLEAN DEFAULT false,
    current_latitude DECIMAL(10,8),
    current_longitude DECIMAL(11,8),
    rating DECIMAL(3,2) DEFAULT 5.0,
    total_deliveries INTEGER DEFAULT 0,
    total_earnings DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- جدول طلبات التوصيل
CREATE TABLE delivery_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id),
    driver_id UUID REFERENCES drivers(id),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN (
        'pending', 'assigned', 'picked_up', 'in_transit', 
        'delivered', 'failed', 'cancelled'
    )),
    pickup_address TEXT NOT NULL,
    delivery_address TEXT NOT NULL,
    delivery_latitude DECIMAL(10,8),
    delivery_longitude DECIMAL(11,8),
    delivery_fee DECIMAL(10,2) NOT NULL,
    distance_km DECIMAL(5,2),
    estimated_time INTEGER,
    actual_time INTEGER,
    proof_photo TEXT,
    signature TEXT,
    delivery_notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    picked_up_at TIMESTAMP,
    delivered_at TIMESTAMP
);

-- جدول تتبع السائقين
CREATE TABLE driver_location_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID NOT NULL REFERENCES drivers(id),
    order_id UUID REFERENCES delivery_orders(id),
    latitude DECIMAL(10,8) NOT NULL,
    longitude DECIMAL(11,8) NOT NULL,
    speed DECIMAL(5,2),
    heading INTEGER,
    recorded_at TIMESTAMP DEFAULT NOW()
);

-- جدول مناطق التوصيل
CREATE TABLE delivery_zones (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    name_ar VARCHAR(100) NOT NULL,
    delivery_fee DECIMAL(10,2) NOT NULL,
    min_order DECIMAL(10,2) DEFAULT 0,
    estimated_time INTEGER,
    polygon JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول تقييمات التوصيل
CREATE TABLE delivery_ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    delivery_id UUID NOT NULL REFERENCES delivery_orders(id),
    driver_id UUID NOT NULL REFERENCES drivers(id),
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- فهارس
CREATE INDEX idx_drivers_available ON drivers(is_available, is_online);
CREATE INDEX idx_drivers_location ON drivers(current_latitude, current_longitude);
CREATE INDEX idx_delivery_orders_status ON delivery_orders(status);
CREATE INDEX idx_delivery_orders_driver ON delivery_orders(driver_id);
CREATE INDEX idx_driver_location_history ON driver_location_history(driver_id, recorded_at);
```

## مكونات الواجهة الأمامية

### المكونات الرئيسية
```
frontend/
├── components/
│   ├── delivery/
│   │   ├── DeliveryDashboard.tsx    # لوحة تحكم التوصيل
│   │   ├── DeliveryOrderCard.tsx    # بطاقة طلب التوصيل
│   │   ├── DriverAssignment.tsx     # تعيين السائق
│   │   ├── DeliveryMap.tsx          # خريطة التتبع
│   │   ├── DriverTracking.tsx       # تتبع السائق
│   │   ├── DeliveryStatus.tsx       # حالة التوصيل
│   │   ├── ProofOfDelivery.tsx      # إثبات التسليم
│   │   └── DeliveryZones.tsx        # إدارة المناطق
│   ├── driver/
│   │   ├── DriverApp.tsx            # تطبيق السائق
│   │   ├── DriverNav.tsx            # تنقل السائق
│   │   ├── ActiveDelivery.tsx       # التوصيل النشط
│   │   ├── DeliveryHistory.tsx      # سجل التوصيلات
│   │   └── EarningsSummary.tsx      # ملخص الأرباح
│   └── map/
│       ├── MapView.tsx              # عرض الخريطة
│       └── MarkerCluster.tsx        # تجميع العلامات
├── pages/
│   └── delivery/
│       ├── index.tsx                # صفحة التوصيل
│       ├── tracking/[id].tsx        # تتبع الطلب
│       ├── zones.tsx                # إدارة المناطق
│       └── drivers.tsx              # إدارة السائقين
└── hooks/
    ├── useDelivery.ts               # هوك التوصيل
    ├── useDriverLocation.ts         # هوك موقع السائق
    └── useMap.ts                    # هوك الخريطة
```

## تدفق العمل

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  استلام       │──▶│  البحث عن    │──▶│  تعيين       │
│  طلب التوصيل  │    │  سائق       │    │  السائق      │
└─────────────┘    └─────────────┘    └─────────────┘
                                              │
                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  التسليم     │◀──│  الوصول      │◀──│  الاستلام    │
│  للعميل      │    │  للعميل      │    │  من المطبخ   │
└─────────────┘    └─────────────┘    └─────────────┘
```

## تتبع الموقع اللحظي

```
┌─────────────────────────────────────────────────┐
│              خريطة التتبع                        │
├─────────────────────────────────────────────────┤
│                                                 │
│   🏪 المطعم                                     │
│     │                                           │
│     │  🏍️ السائق (محمد)                          │
│     │     │                                     │
│     │     │  📍 موقع العميل                      │
│     │     │                                     │
│                                                 │
│   المسافة: 2.5 كم                               │
│   الوقت المقدر: 15 دقيقة                        │
│   الحالة: في الطريق                              │
│                                                 │
└─────────────────────────────────────────────────┘
```

## حساب رسوم التوصيل

### العوامل المؤثرة
1. **المسافة**: رسوم أساسية + رسوم إضافية لكل كيلومتر
2. **المنطقة**: رسوم مختلفة حسب المنطقة
3. **الوقت**: رسوم إضافية في أوقات الذروة
4. **الطلب**: رسوم أقل للطلبات الكبيرة

### معادلة الحساب
```
رسوم التوصيل = الرسوم الأساسية + (المسافة × الرسوم لكل كم) + رسوم المنطقة
```

## إعدادات السائق

| الإعداد | الوصف | القيمة الافتراضية |
|---------|-------|-------------------|
| الحد الأقصى للطلبات | أقصى عدد طلبات في نفس الوقت | 3 |
| نطاق العمل | المسافة القصوى للعمل | 10 كم |
| وقت الاستجابة | مهلة قبول الطلب | 60 ثانية |
| التقييم الأدنى | الحد الأدنى للتقييم | 4.0 |
