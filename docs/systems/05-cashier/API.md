# نظام الكاشي - API Endpoints

## نظرة عامة

نقاط نهاية API لنقطة البيع (POS) وإدارة الخزينة والمدفوعات.

---

## 1. تسجيل دخول الكاشي (PIN)

```
POST /api/cashier/login
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "pin": "1234"
}
```

**الاستجابة (200):**
```json
{
  "session_token": "session-uuid",
  "expires_at": "2026-01-15T23:30:00Z"
}
```

---

## 2. تسجيل خروج الكاشي

```
POST /api/cashier/logout
X-Session-Token: <session_token>
```

---

## 3. جلب طلبات الدفع

```
GET /api/cashier/:restaurantId/orders
X-Session-Token: <session_token>
```

**Query Parameters:**
- `status` - فلترة حسب الحالة (new, preparing, ready, paid)

**الاستجابة (200):**
```json
{
  "orders": [
    {
      "id": "uuid",
      "table_number": 5,
      "status": "ready",
      "total": 1650.00,
      "order_type": "dine_in",
      "items": [...],
      "created_at": "2026-01-15T10:30:00Z"
    }
  ]
}
```

---

## 4. تأكيد الدفع

```
PATCH /api/cashier/orders/:id/pay
X-Session-Token: <session_token>
```

**Request:**
```json
{
  "status": "paid"
}
```

**الاستجابة (200):**
```json
{
  "id": "uuid",
  "status": "paid",
  "message": "تم تأكيد الدفع بنجاح"
}
```

---

## 5. جلب حالة الخزينة

```
GET /api/cashier/register/:restaurantId
Authorization: Bearer <token>
```

---

## 6. جلب إحصائيات المبيعات

```
GET /api/cashier/:restaurantId/stats
X-Session-Token: <session_token>
```

**الاستجابة (200):**
```json
{
  "total_orders_today": 45,
  "total_sales_today": 45000.00,
  "pending_orders": 5
}
```

---

## الأخطاء الشائعة

| الكود | الرسالة | السبب |
|-------|---------|-------|
| 400 | Invalid PIN | PIN خاطئ |
| 401 | Session expired | انتهت صلاحية الجلسة |
| 404 | Order not found | الطلب غير موجود |
| 409 | Already paid | الطلب مدفوع مسبقاً |
| 429 | Too many attempts | تجاوز محاولات الدخول |
| 500 | Internal server error | خطأ في الخادم |
