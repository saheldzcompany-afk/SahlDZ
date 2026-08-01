# نظام التوصيل - API Endpoints

## نظرة عامة

نقاط نهاية API لنظام التوصيل لإدارة السائقين وطلبات التوصيل والتتبع.

---

## 1. جلب طلبات التوصيل

```
GET /api/delivery/:restaurantId/orders
Authorization: Bearer <token>
```

**Query Parameters:**
- `status` - فلترة حسب الحالة

**الاستجابة (200):**
```json
{
  "orders": [
    {
      "id": "uuid",
      "order_id": "uuid",
      "restaurant_id": "uuid",
      "status": "pending",
      "customer_name": "أحمد",
      "customer_phone": "0555123456",
      "customer_address": "شارع الحرية، الجزائر",
      "total": 2500.00,
      "created_at": "2026-01-15T18:00:00Z"
    }
  ]
}
```

---

## 2. جلب سائقين المطعم

```
GET /api/delivery/:restaurantId/drivers
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "drivers": [
    {
      "id": "uuid",
      "restaurant_id": "uuid",
      "telegram_chat_id": 123456789,
      "telegram_username": "ahmed_driver",
      "display_name": "محمد السائق",
      "is_active": true,
      "created_at": "2026-01-15T10:30:00Z"
    }
  ]
}
```

---

## 3. إضافة سائق جديد

```
POST /api/delivery/:restaurantId/drivers
Authorization: Bearer <token>
```

**Request:**
```json
{
  "telegram_chat_id": 123456789,
  "telegram_username": "ahmed_driver",
  "display_name": "محمد السائق"
}
```

**الاستجابة (201):**
```json
{
  "id": "uuid",
  "link_token": "delivery-token-abc123",
  "message": "أرسل البوت للسائق لربط حسابه"
}
```

---

## 4. حذف سائق

```
DELETE /api/delivery/:restaurantId/drivers/:driverId
Authorization: Bearer <token>
```

---

## 5. جلب تعيينات التوصيل

```
GET /api/delivery/:restaurantId/assignments
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "assignments": [
    {
      "id": "uuid",
      "order_id": "uuid",
      "driver_chat_id": 123456789,
      "claimed_at": "2026-01-15T18:05:00Z",
      "confirmed_at": null,
      "followup_count": 0
    }
  ]
}
```

---

## 6. جلب رسائل الطلب على التلجرام

```
GET /api/delivery/:restaurantId/telegram-messages/:orderId
Authorization: Bearer <token>
```

---

## 7. تأكيد الدفع من السائق

```
PATCH /api/delivery/assignments/:assignmentId/confirm
X-Driver-Token: <driver_token>
```

**الاستجابة (200):**
```json
{
  "id": "uuid",
  "confirmed_at": "2026-01-15T18:15:00Z",
  "message": "تم تأكيد التوصيل"
}
```

---

## 8. جلب رمز التوصيل للمطعم

```
GET /api/delivery/:restaurantId/token
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "delivery_token": "delivery-token-abc123",
  "takeaway_token": "takeaway-token-xyz789"
}
```

---

## الأخطاء الشائعة

| الكود | الرسالة | السبب |
|-------|---------|-------|
| 401 | Unauthorized | عدم المصادقة |
| 404 | Driver not found | السائق غير موجود |
| 404 | Assignment not found | التعيين غير موجود |
| 409 | Already assigned | الطلب معيّن لسائق آخر |
| 500 | Internal server error | خطأ في الخادم |
