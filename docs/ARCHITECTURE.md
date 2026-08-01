# بنية المشروع - resto-hub-arabica (ساهل DZ)

## نظرة عامة

نظام إدارة مطاعم متكامل مبني بـ:
- **Frontend:** React 19 + TanStack Router + Tailwind CSS v4 + shadcn/ui
- **Backend:** Go (Golang) - API Server
- **Database:** PostgreSQL + Supabase (optional)
- **الاستضافة:** Vercel (Frontend) + أي خادم Go (Backend)

---

## البنية التقنية

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (React)                       │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────┐   │
│  │   Dashboard  │ │   Customer  │ │   Staff Screens     │   │
│  │   (Admin)    │ │   (QR Menu) │ │   (Kitchen/Waiter)  │   │
│  └─────────────┘ └─────────────┘ └─────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP/REST API
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Backend (Go Server)                      │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────┐   │
│  │   Auth       │ │   Orders    │ │   Operations        │   │
│  │   Service    │ │   Service   │ │   Service           │   │
│  └─────────────┘ └─────────────┘ └─────────────────────┘   │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────┐   │
│  │   Menu       │ │   Payment   │ │   AI Service        │   │
│  │   Service    │ │   Service   │ │   (OpenAI)          │   │
│  └─────────────┘ └─────────────┘ └─────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ SQL
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      PostgreSQL DB                          │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────┐   │
│  │  restaurants │ │   orders    │ │   inventory         │   │
│  │  users       │ │   menu_items│ │   employees         │   │
│  └─────────────┘ └─────────────┘ └─────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## هيكل المشروع

```
resto-hub-arabica/
├── frontend/                    # React Frontend
│   ├── src/
│   │   ├── components/         # UI Components
│   │   ├── routes/             # Pages (TanStack Router)
│   │   ├── hooks/              # Custom Hooks
│   │   ├── lib/                # Utilities
│   │   └── integrations/       # API Clients
│   └── package.json
│
├── backend/                     # Go Backend
│   ├── cmd/
│   │   └── server/
│   │       └── main.go         # Entry point
│   ├── internal/
│   │   ├── auth/               # Authentication
│   │   ├── menu/               # Menu management
│   │   ├── orders/             # Order management
│   │   ├── kitchen/            # Kitchen display
│   │   ├── cashier/            # POS system
│   │   ├── waiter/             # Waiter system
│   │   ├── delivery/           # Delivery management
│   │   ├── inventory/          # Inventory management
│   │   ├── employees/          # Employee management
│   │   ├── finance/            # Financial reports
│   │   ├── telegram/           # Telegram integration
│   │   ├── ai/                 # AI features
│   │   └── database/           # Database layer
│   ├── pkg/
│   │   ├── middleware/          # HTTP middleware
│   │   ├── models/             # Data models
│   │   └── utils/              # Utilities
│   ├── go.mod
│   └── go.sum
│
├── database/
│   └── migrations/             # SQL migrations
│
└── docs/                        # Documentation
```

---

## أنظمة المشروع

| النظام | الملف | الوصف |
|--------|-------|-------|
| [Auth](systems/AUTH.md) | auth/ | المصادقة والتفويض |
| [Menu](systems/MENU.md) | menu/ | إدارة القائمة |
| [Orders](systems/ORDERS.md) | orders/ | إدارة الطلبات |
| [Kitchen](systems/KITCHEN.md) | kitchen/ | شاشة المطبخ |
| [Cashier](systems/CASHIER.md) | cashier/ | نظام الكاشي |
| [Waiter](systems/WAITER.md) | waiter/ | نظام النادل |
| [Delivery](systems/DELIVERY.md) | delivery/ | نظام التوصيل |
| [Dashboard](systems/DASHBOARD.md) | dashboard/ | لوحة التحكم |
| [Operations](systems/OPERATIONS.md) | operations/ | لوحة العمليات |
| [Telegram](systems/TELEGRAM.md) | telegram/ | تكامل Telegram |
| [AI](systems/AI.md) | ai/ | ميزات الذكاء الاصطناعي |

---

## API Endpoints

### المصادقة
```
POST   /api/auth/register        # تسجيل حساب جديد
POST   /api/auth/login           # تسجيل الدخول
POST   /api/auth/logout          # تسجيل الخروج
GET    /api/auth/me              # بيانات المستخدم الحالي
POST   /api/auth/forgot-password # نسيان كلمة المرور
POST   /api/auth/reset-password  # إعادة تعيين كلمة المرور
```

### المطعم
```
GET    /api/restaurants          # قائمة المطاعم
POST   /api/restaurants          # إنشاء مطعم
GET    /api/restaurants/:id      # تفاصيل مطعم
PUT    /api/restaurants/:id      # تحديث مطعم
DELETE /api/restaurants/:id      # حذف مطعم
```

### القائمة
```
GET    /api/menu/:restaurantId       # قائمة المطعم
POST   /api/menu                     # إضافة صنف
PUT    /api/menu/:id                 # تحديث صنف
DELETE /api/menu/:id                 # حذف صنف
GET    /api/menu/categories/:restId  # الفئات
POST   /api/menu/categories          # إضافة فئة
```

### الطلبات
```
GET    /api/orders/:restaurantId     # قائمة الطلبات
POST   /api/orders                   # إنشاء طلب
PUT    /api/orders/:id               # تحديث طلب
PUT    /api/orders/:id/status        # تحديث الحالة
GET    /api/orders/:id/track         # تتبع الطلب
```

### المطبخ
```
GET    /api/kitchen/:restaurantId    # طلبات المطبخ
PUT    /api/kitchen/:id/prepare      # بدء التحضير
PUT    /api/kitchen/:id/ready        # جاهز للتقديم
GET    /api/kitchen/chef/:chefId     # طلبات شيف معين
```

### الكاشي
```
POST   /api/cashier/login            # دخول الكاشي (PIN)
GET    /api/cashier/status           # حالة الكاشي
POST   /api/cashier/lookup           # بحث عن طلب
POST   /api/cashier/pay              # تأكيد الدفع
GET    /api/cashier/z-report         # تقرير Z
```

### النادل
```
POST   /api/waiter/login             # دخول النادل (PIN)
GET    /api/waiter/orders            # طلبات النادل
PUT    /api/waiter/:id/assign        # تعيين طلب
PUT    /api/waiter/:id/served        # تم التقديم
```

### التوصيل
```
POST   /api/delivery/order           # طلب توصيل
GET    /api/delivery/:token          # تفاصيل طلب التوصيل
PUT    /api/delivery/:id/accept      # قبول التوصيل
PUT    /api/delivery/:id/complete    # إتمام التوصيل
```

### المخزون
```
GET    /api/inventory/:restaurantId  # المخزون
POST   /api/inventory                # إضافة مكون
PUT    /api/inventory/:id            # تحديث مكون
GET    /api/inventory/low            # مكونات منخفضة
POST   /api/inventory/count          # جرد المخزون
```

### الموظفين
```
GET    /api/employees/:restaurantId  # قائمة الموظفين
POST   /api/employees                # إضافة موظف
PUT    /api/employees/:id            # تحديث موظف
DELETE /api/employees/:id            # حذف موظف
GET    /api/employees/:id/salary     # راتب الموظف
POST   /api/employees/:id/salary     # دفع راتب
```

### المصاريف
```
GET    /api/expenses/:restaurantId   # قائمة المصاريف
POST   /api/expenses                 # إضافة مصروف
PUT    /api/expenses/:id             # تحديث مصروف
DELETE /api/expenses/:id             # حذف مصروف
```

### التقارير
```
GET    /api/reports/analytics        # تحليلات المبيعات
GET    /api/reports/pnl              # تقرير الأرباح والخسائر
GET    /api/reports/inventory        # تقرير المخزون
GET    /api/reports/employees        # تقرير الموظفين
```

### Telegram
```
POST   /api/telegram/webhook         # Webhook
POST   /api/telegram/link            # ربط حساب
POST   /api/telegram/unlink          # إلغاء الربط
GET    /api/telegram/status          # حالة الاتصال
```

### AI
```
POST   /api/ai/chat                  # المحادثة مع الروبوت
POST   /api/ai/parse-menu            # تحليل صورة القائمة
POST   /api/ai/parse-receipt         # تحليل الإيصال
POST   /api/ai/daily-summary         # ملخص يومي
```

---

## قاعدة البيانات

### الجداول الرئيسية

```
restaurants          # المطاعم
├── users            # المستخدمون (المالكون)
├── tables           # الطاولات (QR tokens)
├── categories       # فئات القائمة
├── menu_items       # أصناف القائمة
├── orders           # الطلبات
├── order_items      # أصناف الطلب
├── reviews          # التقييمات
├── ingredients      # المكونات (المخزون)
├── recipes          # الوصفات
├── recipe_items     # مكونات الوصفة
├── employees        # الموظفين
├── salary_payments  # دفعات الرواتب
├── employee_deductions  # خصومات الموظفين
├── expenses         # المصاريف
├── waste_logs       # سجلات الهدر
├── suppliers        # الموردين
├── supplier_invoices    # فواتير الموردين
├── supplier_transactions  # معاملات الموردين
├── complaints       # الشكاوى
├── inventory_counts # جرد المخزون
├── inventory_count_items  # أصناف الجرد
├── purchase_orders  # أوامر الشراء
├── purchase_order_items  # أصناف أمر الشراء
├── delivery_drivers # سائقو التوصيل
├── delivery_assignments  # تعيينات التوصيل
├── notifications    # الإشعارات
├── waiter_credentials    # بيانات النادل
├── waiter_sessions       # جلسات النادل
├── cashier_credentials   # بيانات الكاشي
├── cashier_sessions      # جلسات الكاشي
├── individual_chef_credentials  # بيانات الشيف
├── individual_chef_sessions     # جلسات الشيف
└── staff_login_attempts         # محاولات الدخول
```

---

## الأمان

### المصادقة
- JWT tokens للجلسات
- PIN codes للطهاة والنادلين والكاشي
- Rate limiting لمحاولات الدخول

### التفويض (Authorization)
- Row Level Security (RLS) في Supabase
- Middleware للتحقق من الصلاحيات
- Ownership validation

### حماية API
- CORS policy
- Rate limiting
- Input validation (Zod)
- SQL injection prevention

---

## النشر

### Frontend (Vercel)
```bash
npm run build
vercel deploy
```

### Backend (Go)
```bash
go build -o server ./cmd/server
./server
```

### Database (Supabase)
```bash
supabase db push
```

---

## متطلبات التشغيل

### Frontend
- Node.js >= 22
- npm أو bun

### Backend
- Go >= 1.22
- PostgreSQL

### متغيرات البيئة

#### Frontend (.env)
```
VITE_API_URL=http://localhost:8080
```

#### Backend (.env)
```
PORT=8080
DATABASE_URL=postgresql://user:pass@localhost:5432/resto
JWT_SECRET=your-secret-key
OPENAI_API_KEY=sk-...
TELEGRAM_BOT_TOKEN=...
```
