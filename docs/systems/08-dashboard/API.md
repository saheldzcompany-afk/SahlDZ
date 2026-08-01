# لوحة التحكم - API Endpoints

## نظرة عامة

نقاط نهاية API للوحة التحكم الإدارية والإحصائيات والتقارير.

---

## 1. إحصائيات عامة

```
GET /api/dashboard/:restaurantId/stats
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "today": {
    "total_orders": 45,
    "total_sales": 45000.00,
    "avg_order_value": 1000.00,
    "tables_occupied": 12,
    "tables_total": 20
  },
  "realtime": {
    "active_orders": 8,
    "pending_payments": 3,
    "kitchen_queue": 5
  }
}
```

---

## 2. إحصائيات المبيعات

```
GET /api/dashboard/:restaurantId/sales
Authorization: Bearer <token>
```

**Query Parameters:**
- `period` - (daily, weekly, monthly)
- `start` - تاريخ البداية
- `end` - تاريخ النهاية

**الاستجابة (200):**
```json
{
  "period": "weekly",
  "data": [
    {
      "date": "2026-01-08",
      "sales": 35000.00,
      "orders": 35
    }
  ],
  "total": 245000.00,
  "average": 35000.00
}
```

---

## 3. أفضل الأطباق

```
GET /api/dashboard/:restaurantId/top-items
Authorization: Bearer <token>
```

**Query Parameters:**
- `period` - (daily, weekly, monthly)
- `limit` - عدد النتائج

**الاستجابة (200):**
```json
{
  "items": [
    {
      "id": "uuid",
      "name": "كبسة لحم",
      "orders_count": 120,
      "total_revenue": 180000.00
    }
  ]
}
```

---

## 4. أداء الموظفين

```
GET /api/dashboard/:restaurantId/employee-performance
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "employees": [
    {
      "id": "uuid",
      "name": "أحمد",
      "role": "waiter",
      "orders_served": 150,
      "total_salary": 50000.00
    }
  ]
}
```

---

## 5. جلب الإعدادات

```
GET /api/dashboard/:restaurantId/settings
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "id": "uuid",
  "name": "مطعم الشرق",
  "logo_url": "https://...",
  "cover_image_url": "https://...",
  "tagline": "أفضل المأكولات العربية",
  "splash_enabled": true,
  "delivery_enabled": true,
  "cashier_enabled": true,
  "chef_enabled": true,
  "daily_summary_enabled": true
}
```

---

## 6. تحديث الإعدادات

```
PUT /api/dashboard/:restaurantId/settings
Authorization: Bearer <token>
```

**Request:**
```json
{
  "name": "مطعم الشرق الجديد",
  "tagline": "أفضل المأكولات العربية في الجزائر",
  "splash_enabled": true,
  "delivery_enabled": true
}
```

---

## 7. جلب سجل النشاطات

```
GET /api/dashboard/:restaurantId/activity
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "activities": [
    {
      "kind": "order_ready",
      "title": "الطلب جاهز",
      "body": "الطلب #42 جاهز للتقديم",
      "order_id": "uuid",
      "created_at": "2026-01-15T10:45:00Z"
    }
  ]
}
```

---

## 8. جلب الشكاوى

```
GET /api/dashboard/:restaurantId/complaints
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "complaints": [
    {
      "id": "uuid",
      "customer_name": "أحمد",
      "customer_phone": "0555123456",
      "type": "food_quality",
      "description": "الطعام بارد",
      "status": "new",
      "created_at": "2026-01-15T10:30:00Z"
    }
  ]
}
```

---

## 9. تسجيل شكوى

```
POST /api/dashboard/:restaurantId/complaints
Authorization: Bearer <token>
```

**Request:**
```json
{
  "customer_name": "أحمد",
  "customer_phone": "0555123456",
  "type": "food_quality",
  "description": "الطعام بارد"
}
```

---

## 10. تحديث حالة الشكوى

```
PATCH /api/dashboard/complaints/:id
Authorization: Bearer <token>
```

**Request:**
```json
{
  "status": "resolved",
  "resolution_notes": "تم استبدال الطلب"
}
```

---

## الأخطاء الشائعة

| الكود | الرسالة | السبب |
|-------|---------|-------|
| 401 | Unauthorized | عدم المصادقة |
| 403 | Forbidden | لا توجد صلاحية |
| 404 | Restaurant not found | المطعم غير موجود |
| 500 | Internal server error | خطأ في الخادم |
