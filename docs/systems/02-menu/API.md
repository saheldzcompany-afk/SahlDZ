# نظام القائمة - API Endpoints

## نظرة عامة

نقاط نهاية API لإدارة القائمة والمكونات والوصفات في المطعم.

---

## 1. جلب قائمة المطعم

```
GET /api/menu/:restaurantId
```

**الاستجابة (200):**
```json
{
  "categories": [
    {
      "id": "uuid",
      "name": "المقبلات",
      "display_order": 0,
      "image_url": "https://...",
      "items": [
        {
          "id": "uuid",
          "name": "سلطة يونانية",
          "description": "سلطة طازجة مع جبنة فيتا",
          "price": 350.00,
          "image_url": "https://...",
          "is_available": true
        }
      ]
    }
  ]
}
```

---

## 2. إضافة فئة جديدة

```
POST /api/menu/categories
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "name": "المقبلات",
  "display_order": 0,
  "image_url": "https://..."
}
```

**الاستجابة (201):**
```json
{
  "id": "uuid",
  "restaurant_id": "uuid",
  "name": "المقبلات",
  "display_order": 0,
  "image_url": "https://...",
  "created_at": "2026-01-15T10:30:00Z"
}
```

---

## 3. تحديث فئة

```
PUT /api/menu/categories/:id
Authorization: Bearer <token>
```

**Request:**
```json
{
  "name": "المقبلات والسلط",
  "display_order": 1
}
```

---

## 4. حذف فئة

```
DELETE /api/menu/categories/:id
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "message": "تم حذف الفئة بنجاح"
}
```

---

## 5. إضافة صنف جديد

```
POST /api/menu
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "category_id": "uuid",
  "name": "سلطة يونانية",
  "description": "سلطة طازجة مع جبنة فيتا والزيتون",
  "price": 350.00,
  "image_url": "https://..."
}
```

**الاستجابة (201):**
```json
{
  "id": "uuid",
  "restaurant_id": "uuid",
  "category_id": "uuid",
  "name": "سلطة يونانية",
  "description": "سلطة طازجة مع جبنة فيتا والزيتون",
  "price": 350.00,
  "image_url": "https://...",
  "is_available": true,
  "created_at": "2026-01-15T10:30:00Z"
}
```

---

## 6. تحديث صنف

```
PUT /api/menu/:id
Authorization: Bearer <token>
```

**Request:**
```json
{
  "name": "سلطة يونانية مميزة",
  "price": 400.00,
  "description": "سلطة مع جبنة فيتا مميزة"
}
```

---

## 7. حذف صنف

```
DELETE /api/menu/:id
Authorization: Bearer <token>
```

---

## 8. تحديث توفر الصنف

```
PATCH /api/menu/:id/availability
Authorization: Bearer <token>
```

**Request:**
```json
{
  "is_available": false
}
```

---

## 9. جلب المكونات (المخزون)

```
GET /api/inventory/:restaurantId
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "ingredients": [
    {
      "id": "uuid",
      "name": "طماطم",
      "unit": "كيلو",
      "current_stock": 25.5,
      "alert_threshold": 5.0,
      "cost_per_unit": 80.00
    }
  ]
}
```

---

## 10. إضافة مكون

```
POST /api/inventory
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "name": "طماطم",
  "unit": "كيلو",
  "current_stock": 25.5,
  "alert_threshold": 5.0,
  "cost_per_unit": 80.00
}
```

---

## 11. تحديث مخزون مكون

```
PATCH /api/inventory/:id/stock
Authorization: Bearer <token>
```

**Request:**
```json
{
  "quantity": 30.0,
  "transaction_type": "purchase",
  "notes": "شراء من المورد"
}
```

---

## 12. جلب مكونات منخفضة

```
GET /api/inventory/low
Authorization: Bearer <token>
```

---

## 13. جلب الوصفات

```
GET /api/menu/recipes/:menuItemId
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "menu_item_id": "uuid",
  "ingredients": [
    {
      "id": "uuid",
      "ingredient_id": "uuid",
      "ingredient_name": "طماطم",
      "quantity": 0.5,
      "unit": "كيلو",
      "cost_per_unit": 80.00,
      "total_cost": 40.00
    }
  ],
  "total_cost": 320.00
}
```

---

## 14. إضافة وصفة

```
POST /api/menu/recipes
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "menu_item_id": "uuid",
  "ingredient_id": "uuid",
  "quantity": 0.5
}
```

---

## 15. جلب الموردين

```
GET /api/suppliers/:restaurantId
Authorization: Bearer <token>
```

---

## 16. إضافة مورد

```
POST /api/suppliers
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "name": "شركة الخضروات",
  "phone": "0555123456",
  "notes": "مورد خضروات طازجة"
}
```

---

## 17. جلب طلبات الشراء

```
GET /api/purchase-orders/:restaurantId
Authorization: Bearer <token>
```

---

## 18. إنشاء طلب شراء

```
POST /api/purchase-orders
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "supplier_id": "uuid",
  "total": 15000.00,
  "notes": "طلب شهري",
  "items": [
    {
      "ingredient_id": "uuid",
      "quantity": 50,
      "unit_price": 80.00,
      "subtotal": 4000.00
    }
  ]
}
```

---

## 19. سجل حركات الهدر

```
GET /api/waste/:restaurantId
Authorization: Bearer <token>
```

---

## 20. تسجيل هدر

```
POST /api/waste
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "ingredient_id": "uuid",
  "quantity": 2.5,
  "reason": "expired",
  "reason_other": null,
  "logged_by": "أحمد",
  "cost": 200.00
}
```

---

## الأخطاء الشائعة

| الكود | الرسالة | السبب |
|-------|---------|-------|
| 400 | Invalid request body | بيانات ناقصة أو غير صحيحة |
| 401 | Unauthorized | عدم المصادقة |
| 403 | Forbidden | لا توجد صلاحية |
| 404 | Not found | الصنف غير موجود |
| 409 | Category has items | الفئة تحتوي أصنافاً |
| 500 | Internal server error | خطأ في الخادم |
