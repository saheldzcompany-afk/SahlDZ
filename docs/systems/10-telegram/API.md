# نظام التلجرام - API Endpoints

## نظرة عامة

نقاط نهاية API لتكامل التلجرام مع النظام.

---

## 1. جلب إعدادات التلجرام

```
GET /api/telegram/:restaurantId/settings
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "telegram_bot_token": null,
  "telegram_bot_username": null,
  "telegram_chat_id": null,
  "telegram_link_token": null,
  "delivery_token": null,
  "takeaway_token": null,
  "summary_bot_token": null,
  "summary_chat_id": null
}
```

---

## 2. تحديث إعدادات التلجرام

```
PUT /api/telegram/:restaurantId/settings
Authorization: Bearer <token>
```

**Request:**
```json
{
  "telegram_bot_token": "YOUR_BOT_TOKEN",
  "telegram_bot_username": "my_restaurant_bot"
}
```

---

## 3. جلب رمز الربط

```
GET /api/telegram/:restaurantId/link-token
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "link_token": "link-token-abc123",
  "link_url": "https://t.me/my_restaurant_bot?start=link-token-abc123"
}
```

---

## 4. Webhook (لبوت التلجرام)

```
POST /webhook/telegram/:restaurantId
Content-Type: application/json
```

**Request (رسالة من التلجرام):**
```json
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

---

## 5. جلب إحصائيات البوت

```
GET /api/telegram/:restaurantId/stats
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "total_users": 500,
  "active_users": 350,
  "total_orders": 1200,
  "today_orders": 45
}
```

---

## أوامر البوت

### أوامر العميل
| الأمر | الوصف |
|-------|-------|
| `/start` | بدء المحادثة / ربط الحساب |
| `/menu` | عرض القائمة |
| `/order` | بدء طلب جديد |
| `/status` | تتبع الطلب |
| `/help` | المساعدة |

### أوامر التوصيل
| الأمر | الوصف |
|-------|-------|
| `/start` | ربط حساب السائق |
| `/orders` | الطلبات المتاحة |
| `/confirm` | تأكيد التوصيل |

---

## الأخطاء الشائعة

| الكود | الرسالة | السبب |
|-------|---------|-------|
| 400 | Invalid bot token | توكن البوت غير صالح |
| 401 | Unauthorized | عدم المصادقة |
| 404 | Restaurant not found | المطعم غير موجود |
| 500 | Internal server error | خطأ في الخادم |
