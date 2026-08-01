# نظام التلجرام - Telegram Integration

## نظرة عامة
تكامل شامل مع تطبيق التلجرام لإدارة المطعم عبر الرسائل. يشمل بوت للعملاء وبوت للموظفين ولوحة تحكم للمدير.

## هيكل الباكند (Go)

```
backend/
├── internal/
│   ├── telegram/
│   │   ├── bot.go                # البوت الرئيسي
│   │   ├── handler.go            # معالجات الرسائل
│   │   ├── service.go            # منطق الأعمال
│   │   ├── repository.go         # التعامل مع قاعدة البيانات
│   │   ├── models.go             # نماذج البيانات
│   │   ├── keyboards.go          # لوحة المفاتيح
│   │   └── messages.go           # الرسائل
│   ├── notifications/
│   │   └── service.go            # خدمة الإشعارات
│   └── orders/
│       └── service.go            # خدمة الطلبات
├── pkg/
│   ├── telegram/
│   │   ├── bot.go                # مكتبة البوت
│   │   ├── api.go                # واجهة برمجة التلجرام
│   │   └── webhook.go            # Webhook
│   └── formatter/
│       └── message.go            # تنسيق الرسائل
└── main.go
```

## نقاط النهاية (API Endpoints)

### إعدادات البوت
```
# تكوين البوت
POST /api/v1/telegram/config
Authorization: Bearer <token>

{
  "bot_token": "YOUR_BOT_TOKEN",
  "webhook_url": "https://yourdomain.com/webhook/telegram",
  "admin_chat_id": -1001234567890,
  "kitchen_chat_id": -1001234567891,
  "delivery_chat_id": -1001234567892
}
```

### Webhook
```
POST /webhook/telegram
Content-Type: application/json

{
  "update_id": 123456,
  "message": {
    "message_id": 1,
    "from": {
      "id": 123456789,
      "first_name": "أحمد",
      "username": "ahmed123"
    },
    "chat": {
      "id": 123456789,
      "type": "private"
    },
    "text": "/start"
  }
}
```

### جلب رسائل البوت
```
GET /api/v1/telegram/messages?chat_id=123456789&limit=50
Authorization: Bearer <token>
```

### إرسال رسالة
```
POST /api/v1/telegram/send
Authorization: Bearer <token>

{
  "chat_id": 123456789,
  "text": "تم تأكيد طلبك #42",
  "parse_mode": "HTML"
}
```

### جلب إحصائيات البوت
```
GET /api/v1/telegram/stats
Authorization: Bearer <token>

Response:
{
  "total_users": 500,
  "active_users": 350,
  "total_orders": 1200,
  "today_orders": 45
}
```

## أوامر البوت

### أوامر العميل
| الأمر | الوصف | الاستجابة |
|-------|-------|-----------|
| `/start` | بدء المحادثة | قائمة الترحيب |
| `/menu` | عرض القائمة | قائمة الطعام |
| `/order` | بدء طلب جديد | خطوات الطلب |
| `/status` | تتبع الطلب | حالة الطلب الحالية |
| `/history` | سجل الطلبات | آخر 10 طلبات |
| `/help` | المساعدة | قائمة الأوامر |
| `/feedback` | ملاحظات | نموذج الملاحظات |
| `/location` | تحديد الموقع | خريطة الموقع |

### أوامر الموظفين
| الأمر | الوصف | الاستجابة |
|-------|-------|-----------|
| `/kitchen` | طلبات المطبخ | الطلبات المعلقة |
| `/orders` | الطلبات النشطة | قائمة الطلبات |
| `/update` | تحديث حالة | تحديث حالة الطلب |
| `/stats` | إحصائيات | إحصائيات اليوم |

### أوامر المدير
| الأمر | الوصف | الاستجابة |
|-------|-------|-----------|
| `/dashboard` | لوحة التحكم | ملخص شامل |
| `/reports` | التقارير | تقارير مفصلة |
| `/alerts` | التنبيهات | التنبيهات النشطة |
| `/broadcast` | إرسال جماعي | إرسال للجميع |

## قاعدة البيانات (Schema)

```sql
-- جدول مستخدمي التلجرام
CREATE TABLE telegram_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    telegram_id BIGINT UNIQUE NOT NULL,
    username VARCHAR(100),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    phone_number VARCHAR(20),
    chat_id BIGINT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    is_admin BOOLEAN DEFAULT false,
    language VARCHAR(10) DEFAULT 'ar',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- جدول طلبات التلجرام
CREATE TABLE telegram_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    telegram_user_id UUID NOT NULL REFERENCES telegram_users(id),
    order_id UUID NOT NULL REFERENCES orders(id),
    chat_id BIGINT NOT NULL,
    message_id INTEGER,
    status VARCHAR(20) DEFAULT 'initiated',
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول رسائل البوت
CREATE TABLE telegram_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    telegram_user_id UUID REFERENCES telegram_users(id),
    message_type VARCHAR(50) NOT NULL,
    direction VARCHAR(10) NOT NULL CHECK (direction IN ('incoming', 'outgoing')),
    content TEXT,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول إعدادات البوت
CREATE TABLE telegram_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT NOW()
);

-- جدول المجموعات
CREATE TABLE telegram_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id BIGINT UNIQUE NOT NULL,
    group_name VARCHAR(200),
    group_type VARCHAR(50),
    purpose VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- فهارس
CREATE INDEX idx_telegram_users_id ON telegram_users(telegram_id);
CREATE INDEX idx_telegram_orders_user ON telegram_orders(telegram_user_id);
CREATE INDEX idx_telegram_messages_user ON telegram_messages(telegram_user_id);
```

## مكونات الواجهة الأمامية

### المكونات الرئيسية
```
frontend/
├── components/
│   ├── telegram/
│   │   ├── TelegramConfig.tsx     # إعدادات البوت
│   │   ├── BotStats.tsx           # إحصائيات البوت
│   │   ├── MessageHistory.tsx     # سجل الرسائل
│   │   ├── BroadcastForm.tsx      # إرسال جماعي
│   │   ├── UserManagement.tsx     # إدارة المستخدمين
│   │   └── GroupManager.tsx       # إدارة المجموعات
│   └── chat/
│       ├── ChatPreview.tsx        # معاينة المحادثة
│       └── QuickReplies.tsx       # ردود سريعة
├── pages/
│   └── telegram/
│       ├── index.tsx              # لوحة تحكم التلجرام
│       ├── config.tsx             # إعدادات البوت
│       ├── users.tsx              # المستخدمين
│       └── messages.tsx           # الرسائل
└── hooks/
    ├── useTelegramBot.ts          # هوك البوت
    └── useTelegramUsers.ts        # هوك المستخدمين
```

## تدفق العمل

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  العميل      │──▶│  البوت       │──▶│  النظام      │
│  يرسل أمر   │    │  يعالج       │    │  ينفذ        │
└─────────────┘    └─────────────┘    └─────────────┘
       │                │                  │
       ▼                ▼                  ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  يستلم      │◀──│  يرسل       │◀──│  يعيد       │
│  الرد       │    │  النتيجة    │    │  النتيجة    │
└─────────────┘    └─────────────┘    └─────────────┘
```

## أمثلة على التفاعل

### تفاعل العميل
```
العميل: /menu
البوت: 📋 قائمة الطعام

🥩 المشويات
1. كباب لحم - 800 دج
2. شاورما - 600 دج
3. لحم مشوي - 1200 دج

🥗 السلطات
4. سلطة يونانية - 400 دج
5. سلطة سيزر - 500 دج

أرسل رقم الطلب المطلوب
```

### تفاعل الموظف
```
النادل: /orders
البوت: 📋 الطلبات النشطة

#42 - الطاولة 5 - قيد التحضير
#43 - الطاولة 8 - جاهز للتقديم
#44 - ديلفري - في الطريق

أرسل رقم الطلب لتحديث الحالة
```

### إشعار المطبخ
```
البوت في مجموعة المطبخ:
🔔 طلب جديد #45

الطاولة: 3
العناصر:
- 2x كباب لحم
- 1x سلطة يونانية
- 2x عصير برتقال

⏰ وقت التحضير المقدر: 15 دقيقة
```

## إعدادات البوت

### إعدادات عامة
| الإعداد | الوصف | القيمة الافتراضية |
|---------|-------|-------------------|
| `bot_token` | توكن البوت | - |
| `webhook_url` | رابط Webhook | - |
| `admin_chat_id` | معرف المجموعة الإدارية | - |
| `kitchen_chat_id` | معرف مجموعة المطبخ | - |
| `delivery_chat_id` | معرف مجموعة التوصيل | - |

### إعدادات الرسائل
| الإعداد | الوصف | القيمة الافتراضية |
|---------|-------|-------------------|
| `welcome_message` | رسالة الترحيب | مرحباً بك في... |
| `order_confirmation` | تأكيد الطلب | تم استلام طلبك... |
| `order_ready` | جاهز للتقديم | طلبك جاهز... |
| `delivery_update` | تحديث التوصيل | السائق في الطريق... |

## الإشعارات

### إشعارات الطلبات
- **طلب جديد**: للمطبخ والنادل
- **تأكيد الطلب**: للعميل
- **بدء التحضير**: للعميل
- **جاهز للتقديم**: للنادل
- **تم التسليم**: للعميل

### إشعارات النظام
- **تنبيه المخزون**: للمدير
- **تنبيه الموظفين**: للمدير
- **تنبيه المبيعات**: للمدير
- **خطأ في النظام**: للمدير
