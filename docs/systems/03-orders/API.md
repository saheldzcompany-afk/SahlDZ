# نظام الطلبات - API Endpoints

## نظرة عامة

نقاط نهاية API لإدارة الطلبات في المطعم من الإنشاء إلى التسليم.

---

## 1. جلب طلبات المطعم

```
GET /api/orders/:restaurantId
Authorization: Bearer <token>
```

**Query Parameters:**
- `status` - فلترة حسب الحالة (new, preparing, ready, paid)
- `page` - رقم الصفحة
- `limit` - عدد النتائج

**الاستجابة (200):**
```json
{
  "orders": [
    {
      "id": "uuid",
      "restaurant_id": "uuid",
      "table_id": "uuid",
      "table_number": 5,
      "status": "new",
      "total": 1650.00,
      "order_type": "dine_in",
      "customer_name": "أحمد",
      "customer_phone": "0555123456",
      "notes": "بدون بصل",
      "acknowledged": false,
      "items": [
        {
          "id": "uuid",
          "menu_item_id": "uuid",
          "name_snapshot": "سلطة يونانية",
          "price_snapshot": 350.00,
          "quantity": 2
        }
      ],
      "created_at": "2026-01-15T10:30:00Z"
    }
  ],
  "total": 45
}
```

---

## 2. إنشاء طلب جديد

```
POST /api/orders
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "table_id": "uuid",
  "order_type": "dine_in",
  "items": [
    {
      "menu_item_id": "uuid",
      "quantity": 2,
      "notes": "بدون بصل"
    },
    {
      "menu_item_id": "uuid",
      "quantity": 1,
      "notes": ""
    }
  ],
  "customer_name": "أحمد",
  "customer_phone": "0555123456",
  "notes": "طلب خاص"
}
```

**الاستجابة (201):**
```json
{
  "id": "uuid",
  "restaurant_id": "uuid",
  "table_id": "uuid",
  "status": "new",
  "total": 1050.00,
  "order_type": "dine_in",
  "items": [...],
  "created_at": "2026-01-15T10:30:00Z"
}
```

---

## 3. جلب طلب محدد

```
GET /api/orders/:id
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "id": "uuid",
  "restaurant_id": "uuid",
  "table_id": "uuid",
  "table_number": 5,
  "status": "preparing",
  "total": 1650.00,
  "order_type": "dine_in",
  "acknowledged": true,
  "items": [...],
  "created_at": "2026-01-15T10:30:00Z",
  "served_at": null
}
```

---

## 4. تحديث حالة الطلب

```
PATCH /api/orders/:id/status
Authorization: Bearer <token>
```

**Request:**
```json
{
  "status": "preparing"
}
```

**الحالات المتاحة:**
| الحالة | الوصف |
|--------|-------|
| `new` | طلب جديد |
| `preparing` | قيد التحضير |
| `ready` | جاهز للتقديم |
| `paid` | تم الدفع |

---

## 5. تعديل الطلب

```
PUT /api/orders/:id
Authorization: Bearer <token>
```

**Request:**
```json
{
  "notes": "ملاحظات إضافية",
  "items": [
    {
      "menu_item_id": "uuid",
      "quantity": 3,
      "notes": ""
    }
  ]
}
```

---

## 6. حذف/إلغاء الطلب

```
DELETE /api/orders/:id
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "message": "تم حذف الطلب بنجاح"
}
```

---

## 7. جلب طلبات الطاولة

```
GET /api/orders/table/:tableId
Authorization: Bearer <token>
```

---

## 8. تتبع حالة الطلب (للوحة المطبخ)

```
GET /api/orders/:restaurantId/preparing
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "orders": [
    {
      "id": "uuid",
      "table_number": 5,
      "status": "preparing",
      "items": [...],
      "elapsed_time": "12:30",
      "created_at": "2026-01-15T10:30:00Z"
    }
  ]
}
```

---

## 9. جلب طلبات الدفع (للكاشي)

```
GET /api/orders/:restaurantId/pending-payment
Authorization: Bearer <token>
```

---

## 10. تأكيد اطلاع المالك على الطلب

```
PATCH /api/orders/:id/acknowledge
Authorization: Bearer <token>
```

---

## الأخطاء الشائعة

| الكود | الرسالة | السبب |
|-------|---------|-------|
| 400 | Invalid request body | بيانات ناقصة |
| 401 | Unauthorized | عدم المصادقة |
| 403 | Forbidden | لا توجد صلاحية |
| 404 | Order not found | الطلب غير موجود |
| 409 | Invalid status transition | تغيير حالة غير مسموح |
| 500 | Internal server error | خطأ في الخادم |
