# نظام المطبخ - API Endpoints

## نظرة عامة

نقاط نهاية API لشاشة عرض المطبخ (KDS) لتحديث حالة تحضير الطلبات.

---

## 1. جلب طلبات المطبخ

```
GET /api/kitchen/:restaurantId
Authorization: Bearer <token>
```

**Query Parameters:**
- `status` - فلترة حسب الحالة (new, preparing, ready)

**الاستجابة (200):**
```json
{
  "orders": [
    {
      "id": "uuid",
      "table_number": 5,
      "status": "preparing",
      "total": 1650.00,
      "order_type": "dine_in",
      "items": [
        {
          "id": "uuid",
          "name_snapshot": "سلطة يونانية",
          "quantity": 2,
          "status": "preparing"
        }
      ],
      "elapsed_time": "12:30",
      "created_at": "2026-01-15T10:30:00Z"
    }
  ],
  "summary": {
    "new": 3,
    "preparing": 5,
    "ready": 2
  }
}
```

---

## 2. بدء تحضير الطلب

```
PATCH /api/kitchen/:id/prepare
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "id": "uuid",
  "status": "preparing",
  "message": "تم بدء التحضير"
}
```

---

## 3. تحديد الطلب كجاهز

```
PATCH /api/kitchen/:id/ready
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "id": "uuid",
  "status": "ready",
  "message": "الطلب جاهز للتقديم"
}
```

---

## 4. جلب طلبات شيف معين (عبر الجلسة)

```
GET /api/kitchen/chef/:chefId
X-Session-Token: <session_token>
```

**الاستجابة (200):**
```json
{
  "orders": [...],
  "assigned_count": 5
}
```

---

## 5. تحديث حالة عنصر محدد

```
PATCH /api/kitchen/items/:itemId/status
Authorization: Bearer <token>
```

**Request:**
```json
{
  "status": "ready"
}
```

---

## 6. WebSocket للتحديثات اللحظية

```
WS /ws/kitchen/:restaurantId
```

**رسائل الصادرة:**
```json
{
  "type": "new_order",
  "order": { "id": "uuid", "table_number": 5, "status": "new", "items": [...] }
}

{
  "type": "status_update",
  "order_id": "uuid",
  "status": "preparing"
}

{
  "type": "order_ready",
  "order_id": "uuid",
  "table_number": 5
}
```

---

## الأخطاء الشائعة

| الكود | الرسالة | السبب |
|-------|---------|-------|
| 401 | Unauthorized | عدم المصادقة |
| 401 | Invalid session | جلسة غير صالحة |
| 404 | Order not found | الطلب غير موجود |
| 409 | Invalid status | حالة غير مسموح بها |
| 500 | Internal server error | خطأ في الخادم |
