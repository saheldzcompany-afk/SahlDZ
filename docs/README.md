# توثيق مشروع ساهل DZ (resto-hub-arabica)

## نظرة عامة

نظام إدارة مطاعم متكامل مبني بـ React + Go + PostgreSQL

---

## البنية العامة

```
resto-hub-arabica/
├── frontend/              # React Frontend
├── backend/               # Go Backend
├── database/              # PostgreSQL Migrations
└── docs/                  # التوثيق
    ├── ARCHITECTURE.md    # البنية العامة
    ├── systems/           # توثيق الأنظمة
    │   ├── 01-auth/       # نظام المصادقة
    │   ├── 02-menu/       # نظام القائمة
    │   ├── 03-orders/     # نظام الطلبات
    │   ├── 04-kitchen/    # شاشة المطبخ
    │   ├── 05-cashier/    # نظام الكاشي
    │   ├── 06-waiter/     # نظام النادل
    │   ├── 07-delivery/   # نظام التوصيل
    │   ├── 08-dashboard/  # لوحة التحكم
    │   ├── 09-operations/ # نظام العمليات
    │   ├── 10-telegram/   # تكامل Telegram
    │   └── 11-ai/         # نظام الذكاء الاصطناعي
    ├── database/          # توثيق قاعدة البيانات
    └── api/               # توثيق API
```

---

## الأنظمة

| # | النظام | المجلد | الوصف |
|---|--------|--------|-------|
| 1 | [Auth](systems/01-auth/README.md) | 01-auth | المصادقة والتفويض |
| 2 | [Menu](systems/02-menu/README.md) | 02-menu | إدارة القائمة |
| 3 | [Orders](systems/03-orders/README.md) | 03-orders | إدارة الطلبات |
| 4 | [Kitchen](systems/04-kitchen/README.md) | 04-kitchen | شاشة المطبخ |
| 5 | [Cashier](systems/05-cashier/README.md) | 05-cashier | نظام الكاشي |
| 6 | [Waiter](systems/06-waiter/README.md) | 06-waiter | نظام النادل |
| 7 | [Delivery](systems/07-delivery/README.md) | 07-delivery | نظام التوصيل |
| 8 | [Dashboard](systems/08-dashboard/README.md) | 08-dashboard | لوحة التحكم |
| 9 | [Operations](systems/09-operations/README.md) | 09-operations | العمليات |
| 10 | [Telegram](systems/10-telegram/README.md) | 10-telegram | تكامل Telegram |
| 11 | [AI](systems/11-ai/README.md) | 11-ai | الذكاء الاصطناعي |

---

## محتوى كل نظام

كل نظام يحتوي على:

| الملف | المحتوى |
|-------|---------|
| `README.md` | نظرة عامة + Go Backend + Frontend |
| `API.md` | جميع API Endpoints مع أمثلة |
| `DB.md` | Database Schema (PostgreSQL) |

---

## تسلسل البناء

### المرحلة 1: الأساسيات
1. [Auth System](systems/01-auth/) - المصادقة
2. [Menu System](systems/02-menu/) - القائمة

### المرحلة 2: العمليات الأساسية
3. [Orders System](systems/03-orders/) - الطلبات
4. [Kitchen System](systems/04-kitchen/) - المطبخ
5. [Cashier System](systems/05-cashier/) - الكاشي
6. [Waiter System](systems/06-waiter/) - النادل

### المرحلة 3: التوصيل
7. [Delivery System](systems/07-delivery/) - التوصيل

### المرحلة 4: الإدارة
8. [Dashboard](systems/08-dashboard/) - لوحة التحكم
9. [Operations](systems/09-operations/) - العمليات

### المرحلة 5: التكامل
10. [Telegram](systems/10-telegram/) - التلجرام
11. [AI](systems/11-ai/) - الذكاء الاصطناعي

---

## روابط سريعة

### للـ Backend (Go)
- [Architecture](ARCHITECTURE.md) - البنية العامة
- [Database Schema](database/) - قاعدة البيانات

### للـ Frontend (React)
- [System Docs](systems/) - توثيق الأنظمة
- [API Reference](api/) - مرجع API

### للنشر
- [Deployment](deployment/) - خطوات النشر

---

## ملاحظات تقنية

### Backend (Go)
- Framework: Gin أو Echo
- Database: PostgreSQL
- Auth: JWT + PIN
- WebSocket: للتحديثات الفورية

### Frontend (React)
- Router: TanStack Router
- UI: shadcn/ui + Tailwind CSS
- State: React Query
- Forms: React Hook Form + Zod

### Database
- PostgreSQL 15+
- Supabase (optional)
- Migrations: SQL files
