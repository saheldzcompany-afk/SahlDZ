# نظام العمليات - API Endpoints

## نظرة عامة

نقاط نهاية API لإدارة المخزون والموظفين والمصروفات والموردين.

---

## 1. جلب المخزون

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

## 2. إضافة مكون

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

## 3. تحديث مخزون مكون

```
PATCH /api/inventory/:id/stock
Authorization: Bearer <token>
```

**Request:**
```json
{
  "quantity": 30.0,
  "notes": "شراء جديد"
}
```

---

## 4. جلب مكونات منخفضة

```
GET /api/inventory/:restaurantId/low
Authorization: Bearer <token>
```

---

## 5. جلب الموردين

```
GET /api/suppliers/:restaurantId
Authorization: Bearer <token>
```

---

## 6. إضافة مورد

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

## 7. جلب معاملات المورد

```
GET /api/suppliers/:supplierId/transactions
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "transactions": [
    {
      "id": "uuid",
      "type": "purchase",
      "amount": 15000.00,
      "notes": "طلب شهري",
      "date": "2026-01-15"
    }
  ],
  "balance": -15000.00
}
```

---

## 8. إضافة معاملة مورد

```
POST /api/suppliers/:supplierId/transactions
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "type": "purchase",
  "amount": 15000.00,
  "notes": "طلب شهري"
}
```

---

## 9. جلب طلبات الشراء

```
GET /api/purchase-orders/:restaurantId
Authorization: Bearer <token>
```

---

## 10. إنشاء طلب شراء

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

## 11. جلب الموظفين

```
GET /api/employees/:restaurantId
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
      "salary_type": "monthly",
      "base_salary": 50000.00,
      "phone": "0555123456",
      "is_active": true
    }
  ]
}
```

---

## 12. إضافة موظف

```
POST /api/employees
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "name": "أحمد",
  "role": "waiter",
  "salary_type": "monthly",
  "base_salary": 50000.00,
  "phone": "0555123456"
}
```

---

## 13. جلب دفعات رواتب الموظف

```
GET /api/employees/:employeeId/salary
Authorization: Bearer <token>
```

---

## 14. تسجيل دفعة راتب

```
POST /api/employees/:employeeId/salary
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "month": "2026-01",
  "base_salary": 50000.00,
  "total_deductions": 5000.00,
  "net_salary": 45000.00,
  "notes": "راتب يناير"
}
```

---

## 15. جلب خصومات الموظف

```
GET /api/employees/:employeeId/deductions
Authorization: Bearer <token>
```

---

## 16. إضافة خصم

```
POST /api/employees/:employeeId/deductions
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "type": "advance",
  "amount": 5000.00,
  "quantity": 1,
  "label": "سلفة",
  "month": "2026-01"
}
```

---

## 17. جلب المصروفات

```
GET /api/expenses/:restaurantId
Authorization: Bearer <token>
```

**Query Parameters:**
- `month` - فلترة حسب الشهر (YYYY-MM)

**الاستجابة (200):**
```json
{
  "expenses": [
    {
      "id": "uuid",
      "category": "rent",
      "custom_label": null,
      "amount": 100000.00,
      "date": "2026-01-01",
      "notes": "إيجار شهر يناير",
      "is_recurring": true,
      "month": "2026-01"
    }
  ],
  "total": 150000.00
}
```

---

## 18. إضافة مصروف

```
POST /api/expenses
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "category": "rent",
  "amount": 100000.00,
  "date": "2026-01-01",
  "notes": "إيجار شهر يناير",
  "is_recurring": true,
  "month": "2026-01"
}
```

---

## 19. جلب سجل الهدر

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
  "cost": 200.00
}
```

---

## 21. جلب جرد المخزون

```
GET /api/inventory-counts/:restaurantId
Authorization: Bearer <token>
```

---

## 22. إنشاء جرد جديد

```
POST /api/inventory-counts
Authorization: Bearer <token>
```

**Request:**
```json
{
  "restaurant_id": "uuid",
  "count_date": "2026-01-15",
  "items": [
    {
      "ingredient_id": "uuid",
      "counted_qty": 23.5
    }
  ]
}
```

---

## الأخطاء الشائعة

| الكود | الرسالة | السبب |
|-------|---------|-------|
| 400 | Invalid request body | بيانات ناقصة |
| 401 | Unauthorized | عدم المصادقة |
| 403 | Forbidden | لا توجد صلاحية |
| 404 | Not found | العنصر غير موجود |
| 500 | Internal server error | خطأ في الخادم |
