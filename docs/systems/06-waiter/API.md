# نظام النادل - API Endpoints

## نظرة عامة

نقاط نهاية API لنظام النادل لإدارة الطاولات واستلام الطلبات وتتبع حالتها.

---

## 1. جلب طاولات المطعم

```
GET /api/tables/:restaurantId
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "tables": [
    {
      "id": "uuid",
      "table_number": 1,
      "qr_token": "TABLE-1-abc123",
      "has_active_order": true,
      "current_order": {
        "id": "uuid",
        "status": "preparing",
        "total": 1650.00
      }
    }
  ]
}
```

---

## 2. إضافة طاولة جديدة

```
POST /api/tables
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "table_number": 1
}
```

**الاستجابة (201):**
```json
{
  "id": "uuid",
  "table_number": 1,
  "qr_token": "TABLE-1-abc123",
  "created_at": "2026-01-15T10:30:00Z"
}
```

---

## 3. جلب طلبات النادل

```
GET /api/waiter/:restaurantId/orders
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "orders": [
    {
      "id": "uuid",
      "table_number": 5,
      "status": "ready",
      "total": 1650.00,
      "items": [...],
      "created_at": "2026-01-15T10:30:00Z"
    }
  ]
}
```

---

## 4. إنشاء طلب للطاولة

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
    }
  ]
}
```

---

## 5. طلب مساعدة

```
POST /api/notifications
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "kind": "assist_request",
  "title": "طلب مساعدة - الطاولة 5",
  "body": "العميل يطلب الحساب",
  "order_id": "uuid"
}
```

---

## 6. جلب الإشعارات

```
GET /api/notifications/:restaurantId
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "notifications": [
    {
      "id": "uuid",
      "kind": "order_ready",
      "title": "الطلب جاهز",
      "body": "الطلب #42 جاهز للتقديم - الطاولة 5",
      "order_id": "uuid",
      "read_at": null,
      "created_at": "2026-01-15T10:45:00Z"
    }
  ]
}
```

---

## 7. تأكيد قراءة الإشعار

```
PATCH /api/notifications/:id
Authorization: Bearer <token>
```

**Request:**
```json
{
  "read_at": "2026-01-15T10:50:00Z"
}
```

---

## 8. مسح QR Code للطاولة

```
GET /api/tables/qr/:qrToken
```

**الاستجابة (200):**
```json
{
  "table": {
    "id": "uuid",
    "table_number": 5,
    "restaurant_id": "uuid",
    "restaurant_name": "مطعم الشرق"
  }
}
```

---

## 9. جلب القائمة للزبون عبر QR

```
GET /api/menu/qr/:qrToken
```

**الاستجابة (200):**
```json
{
  "restaurant": {
    "id": "uuid",
    "name": "مطعم الشرق",
    "logo_url": "https://..."
  },
  "categories": [...]
}
```

---

## الأخطاء الشائعة

| الكود | الرسالة | السبب |
|-------|---------|-------|
| 401 | Unauthorized | عدم المصادقة |
| 404 | Table not found | الطاولة غير موجودة |
| 404 | Invalid QR token | رمز QR غير صالح |
| 500 | Internal server error | خطأ في الخادم |
