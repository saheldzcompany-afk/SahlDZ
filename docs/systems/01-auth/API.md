# Auth API Endpoints

## التسجيل وتسجيل الدخول

### POST /api/auth/register
تسجيل حساب جديد (المالك)

**Request:**
```json
{
    "email": "owner@restaurant.com",
    "password": "password123",
    "restaurant_name": "مطعم الشرق"
}
```

**Response (201):**
```json
{
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
        "id": "uuid",
        "email": "owner@restaurant.com",
        "restaurant_id": "uuid"
    }
}
```

---

### POST /api/auth/login
تسجيل دخول المالك

**Request:**
```json
{
    "email": "owner@restaurant.com",
    "password": "password123"
}
```

**Response (200):**
```json
{
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
        "id": "uuid",
        "email": "owner@restaurant.com",
        "restaurant_id": "uuid"
    }
}
```

---

### POST /api/auth/logout
تسجيل الخروج

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
    "message": "Logged out successfully"
}
```

---

### GET /api/auth/me
جلب بيانات المستخدم الحالي

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
    "id": "uuid",
    "email": "owner@restaurant.com",
    "restaurant_id": "uuid",
    "restaurant_name": "مطعم الشرق"
}
```

---

## دخول الموظفين (PIN)

### POST /api/staff/login
دخول الموظف بـ PIN

**Request:**
```json
{
    "restaurant_id": "uuid",
    "pin": "1234",
    "role": "chef"
}
```

**Response (200):**
```json
{
    "session_token": "session-uuid",
    "staff": {
        "id": "uuid",
        "name": "أحمد",
        "role": "chef"
    }
}
```

---

### POST /api/staff/logout
تسجيل خروج الموظف

**Headers:**
```
X-Session-Token: <session_token>
```

**Response (200):**
```json
{
    "message": "Logged out successfully"
}
```

---

## إدارة حسابات الموظفين

### POST /api/staff
إضافة موظف جديد

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
    "restaurant_id": "uuid",
    "name": "أحمد",
    "pin": "1234",
    "role": "chef"
}
```

**Response (201):**
```json
{
    "id": "uuid",
    "name": "أحمد",
    "role": "chef",
    "is_active": true
}
```

---

### GET /api/staff/:restaurantId
قائمة موظفي المطعم

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
    "chefs": [...],
    "waiters": [...],
    "cashiers": [...]
}
```

---

### PUT /api/staff/:id
تحديث بيانات موظف

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
    "name": "أحمد الجديد",
    "is_active": false
}
```

---

### DELETE /api/staff/:id
حذف موظف

**Headers:**
```
Authorization: Bearer <token>
```

---

### PUT /api/staff/:id/pin
تغيير PIN الموظف

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
    "old_pin": "1234",
    "new_pin": "5678"
}
```

---

## الأخطاء الشائعة

| الكود | الرسالة | السبب |
|-------|---------|-------|
| 400 | Invalid request body | بيانات ناقصة |
| 401 | Invalid credentials | بريد أو كلمة مرور خاطئة |
| 401 | Invalid PIN | PIN خاطئ |
| 401 | Session expired | انتهت صلاحية الجلسة |
| 403 | Unauthorized | لا توجد صلاحية |
| 409 | Email already exists | البريد مسجل مسبقاً |
| 429 | Too many attempts | تجاوز المحاولات |
| 500 | Internal server error | خطأ في الخادم |
