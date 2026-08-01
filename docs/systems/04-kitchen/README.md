# نظام عرض المطبخ - Kitchen Display System (KDS)

## نظرة عامة
نظام عرض رقمي للمطبخ يعرض الطلبات الواردة بشكل لحظي ويرتبها حسب الأولوية. يتيح للشيفات تحديث حالة التحضير وإدارة سير العمل في المطبخ بكفاءة عالية.

## هيكل الباكند (Go)

```
backend/
├── internal/
│   ├── kitchen/
│   │   ├── handler.go            # معالجات HTTP
│   │   ├── service.go            # منطق الأعمال
│   │   ├── repository.go         # التعامل مع قاعدة البيانات
│   │   ├── models.go             # نماذج البيانات
│   │   └── websocket.go          # اتصال WebSocket للتحديثات اللحظية
│   ├── orders/
│   │   └── service.go            # خدمة الطلبات (مشاركة)
│   └── notifications/
│       └── service.go            # خدمة الإشعارات
├── pkg/
│   ├── websocket/
│   │   ├── hub.go                # مركز إدارة الاتصالات
│   │   └── client.go             # عميل WebSocket
│   └── audio/
│       └── alert.go              # أصوات التنبيه
└── main.go
```

## نقاط النهاية (API Endpoints)

### جلب طلبات المطبخ
```
GET /api/v1/kitchen/orders?station=all&status=preparing
Authorization: Bearer <token>

Response:
{
  "orders": [
    {
      "id": "uuid",
      "order_number": 42,
      "table_number": 5,
      "order_type": "dine_in",
      "status": "preparing",
      "items": [...],
      "priority": "normal",
      "elapsed_time": "12:30",
      "created_at": "2024-01-15T10:30:00Z"
    }
  ],
  "summary": {
    "pending": 3,
    "preparing": 5,
    "ready": 2
  }
}
```

### تحديث حالة العنصر
```
PATCH /api/v1/kitchen/items/:id/status
Authorization: Bearer <token>

{
  "status": "ready",
  "station": "grill"
}
```

### تحديث حالة الطلب الكامل
```
PATCH /api/v1/kitchen/orders/:id/status
Authorization: Bearer <token>

{
  "status": "ready",
  "notes": "جاهز للتقديم"
}
```

### جلب المحطات
```
GET /api/v1/kitchen/stations
Authorization: Bearer <token>

Response:
{
  "stations": [
    {
      "id": "grill",
      "name": "الشواية",
      "current_orders": 3,
      "avg_time": "15:00"
    }
  ]
}
```

### WebSocket للتحديثات اللحظية
```
WS /ws/kitchen?station=grill

Messages:
{
  "type": "new_order",
  "order": { ... }
}

{
  "type": "status_update",
  "order_id": "uuid",
  "item_id": "uuid",
  "status": "ready"
}
```

### تبديل صوت التنبيه
```
PATCH /api/v1/kitchen/settings/alert
Authorization: Bearer <token>

{
  "enabled": true,
  "sound_type": "bell"
}
```

## قاعدة البيانات (Schema)

```sql
-- جدول محطات المطبخ
CREATE TABLE kitchen_stations (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    name_ar VARCHAR(100) NOT NULL,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول ربط العناصر بالمحطات
CREATE TABLE menu_item_stations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    menu_item_id UUID NOT NULL REFERENCES menu_items(id),
    station_id VARCHAR(50) NOT NULL REFERENCES kitchen_stations(id),
    prep_time_minutes INTEGER DEFAULT 10,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(menu_item_id, station_id)
);

-- جدول سجل تحضير العناصر
CREATE TABLE item_preparation_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_item_id UUID NOT NULL REFERENCES order_items(id),
    station_id VARCHAR(50) REFERENCES kitchen_stations(id),
    chef_id UUID REFERENCES users(id),
    status VARCHAR(20) NOT NULL,
    started_at TIMESTAMP DEFAULT NOW(),
    completed_at TIMESTAMP,
    notes TEXT
);

-- جدول إعدادات المطبخ
CREATE TABLE kitchen_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key VARCHAR(50) UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT NOW()
);

-- فهارس
CREATE INDEX idx_kitchen_orders_status ON order_items(status);
CREATE INDEX idx_kitchen_stations ON menu_item_stations(station_id);
CREATE INDEX idx_item_preparation_log_order ON item_preparation_log(order_item_id);
```

## مكونات الواجهة الأمامية

### المكونات الرئيسية
```
frontend/
├── components/
│   ├── kitchen/
│   │   ├── KitchenDisplay.tsx       # العرض الرئيسي للمطبخ
│   │   ├── KitchenOrderCard.tsx     # بطاقة الطلب في المطبخ
│   │   ├── KitchenItemRow.tsx       # صف عنصر الطعام
│   │   ├── StationHeader.tsx        # رأس المحطة
│   │   ├── StationTabs.tsx          # تبويبات المحطات
│   │   ├── PrepTimer.tsx            # مؤقت التحضير
│   │   ├── AudioAlert.tsx           # مكون الصوت
│   │   └── KitchenStats.tsx         # إحصائيات المطبخ
│   └── common/
│       ├── CountdownTimer.tsx       # عداد تنازلي
│       └── PriorityBadge.tsx        # شارة الأولوية
├── pages/
│   └── kitchen/
│       ├── index.tsx                # صفحة المطبخ الرئيسية
│       └── station/[id].tsx         # صفحة محطة محددة
├── hooks/
│   ├── useKitchenOrders.ts          # هوك طلبات المطبخ
│   ├── useWebSocket.ts              # هوك WebSocket
│   └── useKitchenAudio.ts           # هوك الصوت
└── stores/
    └── kitchenStore.ts              # إدارة الحالة
```

## تدفق العمل

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  استلام الطلب  │──▶│  توزيع على    │──▶│  بدء التحضير  │
│  من النظام     │    │  المحطات      │    │              │
└─────────────┘    └─────────────┘    └─────────────┘
                                              │
                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  إشعار النادل  │◀──│  اكتمال       │◀──│  جاري         │
│              │    │  التحضير      │    │  التحضير      │
└─────────────┘    └─────────────┘    └─────────────┘
```

## توزيع المحطات

```
┌─────────────────────────────────────────────────────┐
│                    المطبخ                           │
├─────────────┬─────────────┬─────────────────────────┤
│  المحطة 1   │  المحطة 2   │      المحطة 3          │
│  المشويات   │  الصلصات    │      المشروبات          │
│  (Grill)    │  (Sauces)   │      (Drinks)          │
├─────────────┼─────────────┼─────────────────────────┤
│  - كباب     │  - صلصة     │  - عصائر               │
│  - شاورما   │    طماطم     │  - مشروبات غازية        │
│  - لحم مشوي │  - صلصة     │  - ماء                  │
│             │    بيضاء     │  - قهوة/شاي            │
└─────────────┴─────────────┴─────────────────────────┘
```

## الأولوية والألوان

| الأولوية | اللون | الوصف |
|----------|-------|-------|
| عادي | أزرق | الطلبات العادية |
| مستعجل | أصفر | الطلبات المستعجلة |
| عاجل | أحمر | الطلبات العاجلة جداً |
| مكتمل | أخضر | العناصر المكتملة |

## التنبيهات

### أصوات التنبيه
- **جرس جديد**: عند وصول طلب جديد
- **تنبيه مستعجل**: للطلبات المستعجلة
- **اكتمال**: عند اكتمال تحضير عنصر
- **เตือน**: للطلبات التي تجاوزت الوقت المحدد

### إعدادات العرض
- تغيير حجم الخط
- تغيير لون الخلفية
- تبديل بين الوضع النهاري والليلي
- ترتيب الطلبات حسب الوقت أو الأولوية
