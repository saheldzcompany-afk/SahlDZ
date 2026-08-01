# لوحة التحكم الإدارية - Admin Dashboard

## نظرة عامة
لوحة تحكم شاملة للمدير توفر رؤية شاملة لجميع جوانب المطعم. تتضمن إحصائيات لحظية وتقارير مفصلة وإدارة الإعدادات والصلاحيات.

## هيكل الباكند (Go)

```
backend/
├── internal/
│   ├── dashboard/
│   │   ├── handler.go            # معالجات HTTP
│   │   ├── service.go            # منطق الأعمال
│   │   ├── repository.go         # التعامل مع قاعدة البيانات
│   │   └── models.go             # نماذج البيانات
│   ├── analytics/
│   │   ├── handler.go            # التحليلات
│   │   ├── service.go            # منطق التحليلات
│   │   └── models.go             # نماذج البيانات
│   ├── reports/
│   │   ├── handler.go            # التقارير
│   │   ├── service.go            # منطق التقارير
│   │   └── generator.go          # مولد التقارير
│   ├── settings/
│   │   ├── handler.go            # الإعدادات
│   │   └── service.go            # منطق الإعدادات
│   └── users/
│       ├── handler.go            # إدارة المستخدمين
│       └── service.go            # منطق المستخدمين
├── pkg/
│   ├── analytics/
│   │   ├── chart.go              # الرسوم البيانية
│   │   └── metrics.go            # المقاييس
│   ├── reports/
│   │   ├── pdf.go                # توليد PDF
│   │   ├── excel.go              # توليد Excel
│   │   └── email.go              # إرسال بالإيميل
│   └── cache/
│       └── redis.go              # التخزين المؤقت
└── main.go
```

## نقاط النهاية (API Endpoints)

### إحصائيات عامة
```
GET /api/v1/dashboard/stats
Authorization: Bearer <token>

Response:
{
  "today": {
    "total_orders": 45,
    "total_sales": 45000,
    "total_customers": 38,
    "avg_order_value": 1000,
    "avg_wait_time": "12:30",
    "tables_occupied": 12,
    "tables_total": 20
  },
  "comparison": {
    "sales_change": "+15%",
    "orders_change": "+10%",
    "customers_change": "+5%"
  },
  "realtime": {
    "active_orders": 8,
    "pending_payments": 3,
    "kitchen_queue": 5
  }
}
```

### إحصائيات المبيعات
```
GET /api/v1/dashboard/sales?period=weekly&start=2024-01-08&end=2024-01-15
Authorization: Bearer <token>

Response:
{
  "period": "weekly",
  "data": [
    {
      "date": "2024-01-08",
      "sales": 35000,
      "orders": 35
    }
  ],
  "total": 245000,
  "average": 35000,
  "trend": "increasing"
}
```

### أفضل الأطباق
```
GET /api/v1/dashboard/top-items?period=monthly&limit=10
Authorization: Bearer <token>

Response:
{
  "items": [
    {
      "id": "uuid",
      "name": "كبسة لحم",
      "name_ar": "كبسة لحم",
      "orders_count": 120,
      "total_revenue": 180000,
      "avg_rating": 4.8
    }
  ]
}
```

### أداء الموظفين
```
GET /api/v1/dashboard/employee-performance?period=monthly
Authorization: Bearer <token>

Response:
{
  "employees": [
    {
      "id": "uuid",
      "name": "أحمد",
      "role": "waiter",
      "orders_served": 150,
      "avg_rating": 4.7,
      "punctuality": "98%",
      "tips": 15000
    }
  ]
}
```

### تحليلات متقدمة
```
GET /api/v1/dashboard/analytics/advanced
Authorization: Bearer <token>

Response:
{
  "peak_hours": [
    {"hour": "12:00-13:00", "orders": 25},
    {"hour": "19:00-20:00", "orders": 30}
  ],
  "customer_patterns": {
    "avg_stay_time": "45:00",
    "repeat_rate": "65%",
    "peak_days": ["Friday", "Saturday"]
  },
  "menu_analysis": {
    "most_profitable": "كبسة لحم",
    "least_profitable": "سلطة",
    "cross_selling": ["بيبسي + هوت دوج"]
  }
}
```

### إدارة المستخدمين
```
GET /api/v1/dashboard/users?page=1&limit=20
POST /api/v1/dashboard/users
PUT /api/v1/dashboard/users/:id
DELETE /api/v1/dashboard/users/:id
```

### إدارة الإعدادات
```
GET /api/v1/dashboard/settings
PUT /api/v1/dashboard/settings

{
  "restaurant_name": "مطعم الأكلات العربية",
  "tax_rate": 10,
  "currency": "DZD",
  "opening_time": "08:00",
  "closing_time": "23:00"
}
```

### تقارير مخصصة
```
POST /api/v1/dashboard/reports/generate
Authorization: Bearer <token>

{
  "type": "sales",
  "period": "monthly",
  "start_date": "2024-01-01",
  "end_date": "2024-01-31",
  "format": "pdf",
  "include_charts": true
}
```

## قاعدة البيانات (Schema)

```sql
-- جدول الإعدادات
CREATE TABLE system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    setting_type VARCHAR(20) DEFAULT 'string',
    description TEXT,
    updated_by UUID REFERENCES users(id),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- جدول سجل النشاطات
CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id UUID,
    details JSONB,
    ip_address INET,
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول التقارير المحفوظة
CREATE TABLE saved_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_type VARCHAR(50) NOT NULL,
    report_name VARCHAR(100) NOT NULL,
    parameters JSONB NOT NULL,
    result JSONB,
    file_path TEXT,
    generated_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول الإشعارات الإدارية
CREATE TABLE admin_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    priority VARCHAR(20) DEFAULT 'normal',
    is_read BOOLEAN DEFAULT false,
    target_role VARCHAR(50),
    created_at TIMESTAMP DEFAULT NOW()
);

-- فهارس
CREATE INDEX idx_activity_logs_user ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_action ON activity_logs(action);
CREATE INDEX idx_activity_logs_date ON activity_logs(created_at);
CREATE INDEX idx_saved_reports_type ON saved_reports(report_type);
CREATE INDEX idx_admin_notifications_read ON admin_notifications(is_read);
```

## مكونات الواجهة الأمامية

### المكونات الرئيسية
```
frontend/
├── components/
│   ├── dashboard/
│   │   ├── StatsCards.tsx          # بطاقات الإحصائيات
│   │   ├── SalesChart.tsx          # رسم بياني للمبيعات
│   │   ├── OrdersChart.tsx         # رسم بياني للطلبات
│   │   ├── TopItems.tsx            # أفضل الأطباق
│   │   ├── RecentActivity.tsx      # النشاط الأخير
│   │   ├── RealtimeStats.tsx       # إحصائيات لحظية
│   │   ├── OccupancyGauge.tsx      # مقياس اشغال الطاولات
│   │   └── RevenueTrend.tsx        # اتجاه الإيرادات
│   ├── charts/
│   │   ├── LineChart.tsx           # رسم خطي
│   │   ├── BarChart.tsx            # رسم أعمدة
│   │   ├── PieChart.tsx            # رسم دائري
│   │   └── HeatMap.tsx             # خريطة حرارية
│   ├── reports/
│   │   ├── ReportBuilder.tsx       # منشئ التقارير
│   │   ├── ReportPreview.tsx       # معاينة التقرير
│   │   └── ReportHistory.tsx       # سجل التقارير
│   ├── settings/
│   │   ├── GeneralSettings.tsx     # الإعدادات العامة
│   │   ├── RolePermissions.tsx     # صلاحيات الأدوار
│   │   └── NotificationSettings.tsx # إعدادات الإشعارات
│   └── users/
│       ├── UserList.tsx            # قائمة المستخدمين
│       ├── UserForm.tsx            # نموذج المستخدم
│       └── UserPermissions.tsx     # صلاحيات المستخدم
├── pages/
│   └── dashboard/
│       ├── index.tsx               # لوحة التحكم الرئيسية
│       ├── analytics.tsx           # التحليلات
│       ├── reports.tsx             # التقارير
│       ├── users.tsx               # إدارة المستخدمين
│       ├── settings.tsx            # الإعدادات
│       └── activity.tsx            # سجل النشاطات
├── hooks/
│   ├── useDashboard.ts             # هوك لوحة التحكم
│   ├── useAnalytics.ts             # هوك التحليلات
│   ├── useReports.ts               # هوك التقارير
│   └── useRealtime.ts              # هوك البيانات اللحظية
└── stores/
    └── dashboardStore.ts           # إدارة الحالة
```

## تدفق العمل

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  عرض         │──▶│  تحليل       │──▶│  اتخاذ       │
│  البيانات    │    │  البيانات    │    │  القرار      │
└─────────────┘    └─────────────┘    └─────────────┘
       │                │                  │
       ▼                ▼                  ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  رسوم بيانية │    │  تقارير     │    │  توصيات     │
│  لحظية       │    │  مفصلة      │    │  ذكية       │
└─────────────┘    └─────────────┘    └─────────────┘
```

## الصلاحيات حسب الدور

```
┌────────────────┬─────────────────────────────────────┐
│     الدور       │           الصلاحيات                 │
├────────────────┼─────────────────────────────────────┤
│  Super Admin   │  كل شيء                             │
│  Manager       │  قراءة + تعديل + تقارير              │
│  Cashier       │  قراءة + مبيعات + تقارير يومية       │
│  Waiter        │  قراءة + طلبات                       │
│  Kitchen       │  قراءة + مطبخ                        │
│  Delivery      │  قراءة + توصيلات                     │
│  Viewer        │  قراءة فقط                           │
└────────────────┴─────────────────────────────────────┘
```

## التقارير المتاحة

| التقرير | الوصف | التردد |
|---------|-------|--------|
| يومي | ملخص يومي | يومي |
| أسبوعي | أداء الأسبوع | أسبوعي |
| شهري | تحليل شامل | شهري |
| المبيعات | تفاصيل المبيعات | حسب الطلب |
| المخزون | حالة المخزون | يومي |
| الموظفين | أداء الموظفين | أسبوعي |
| الديليفري | توصيلات التوصيل | يومي |

## الإشعارات الإدارية

### أنواع الإشعارات
- **تنبيه المخزون**: عند انخفاض المخزون
- **تنبيه المبيعات**: عند تحقيق هدف
- **تنبيه الموظفين**: تأخير أو غياب
- **تنبيه النظام**: أخطاء أو مشاكل تقنية
- **تنبيه الأمان**: محاولات تسجيل دخول مشبوهة
