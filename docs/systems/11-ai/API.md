# نظام الذكاء الاصطناعي - API Endpoints

## نظرة عامة

نقاط نهاية API لميزات الذكاء الاصطناعي: شات بوت، تحليل القائمة، تحليل الفواتير، والتوصيات.

---

## 1. محادثة مع الشات بوت

```
POST /api/ai/chat
Authorization: Bearer <token>
```

**Request:**
```json
{
  "message": "ما هي أطباق اليوم؟",
  "context": {
    "user_id": "uuid",
    "conversation_id": "uuid",
    "language": "ar"
  }
}
```

**الاستجابة (200):**
```json
{
  "reply": "أطباق اليوم هي:\n1. كباب لحم - 800 دج\n2. شاورما دجاج - 600 دج\n3. سلطة سيزر - 500 دج\n\nهل تريد أن أضيف طلباً؟",
  "intent": "menu_inquiry",
  "entities": ["today_menu"],
  "suggestions": ["أضف كباب", "عرض القائمة الكاملة"]
}
```

---

## 2. إنشاء محادثة جديدة

```
POST /api/ai/chat/conversation
Authorization: Bearer <token>
```

**الاستجابة (201):**
```json
{
  "conversation_id": "uuid",
  "created_at": "2026-01-15T10:30:00Z"
}
```

---

## 3. سجل المحادثات

```
GET /api/ai/chat/history/:conversation_id
Authorization: Bearer <token>
```

**الاستجابة (200):**
```json
{
  "messages": [
    {
      "id": "uuid",
      "role": "user",
      "content": "ما هي أطباق اليوم؟",
      "intent": "menu_inquiry",
      "created_at": "2026-01-15T10:30:00Z"
    },
    {
      "id": "uuid",
      "role": "assistant",
      "content": "أطباق اليوم هي: ...",
      "created_at": "2026-01-15T10:30:01Z"
    }
  ]
}
```

---

## 4. تحليل صورة القائمة

```
POST /api/ai/menu/analyze
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Form Data:**
- `image` - صورة القائمة

**الاستجابة (200):**
```json
{
  "items": [
    {
      "name": "كبسة لحم",
      "description": "أرز باللحم والخضار",
      "price": 1200,
      "category": "main_course",
      "confidence": 0.95
    }
  ],
  "suggestions": [
    {
      "action": "add_to_menu",
      "item": "كبسة لحم"
    }
  ]
}
```

---

## 5. تحسين وصف القائمة

```
POST /api/ai/menu/optimize-descriptions
Authorization: Bearer <token>
```

**Request:**
```json
{
  "items": [
    {
      "name": "كبسة لحم",
      "description": "أرز مع لحم"
    }
  ]
}
```

**الاستجابة (200):**
```json
{
  "optimized": [
    {
      "name": "كبسة لحم",
      "original_description": "أرز مع لحم",
      "optimized_description": "كبسة لحم تقليدية مع أرز بالزعفران ولحم غنم طريومخلوبلاتخضار طازجة",
      "confidence": 0.92
    }
  ]
}
```

---

## 6. تحليل فاتورة

```
POST /api/ai/receipt/analyze
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Form Data:**
- `image` - صورة الفاتورة

**الاستجابة (200):**
```json
{
  "receipt_number": "INV-001",
  "date": "2026-01-15",
  "items": [
    {
      "name": "كبسة لحم",
      "quantity": 2,
      "price": 1200,
      "total": 2400
    }
  ],
  "subtotal": 2400,
  "tax": 240,
  "total": 2640,
  "payment_method": "cash",
  "confidence": 0.92
}
```

---

## 7. تحليل مشاعر التقييم

```
POST /api/ai/sentiment/analyze
Authorization: Bearer <token>
```

**Request:**
```json
{
  "text": "الطعام ممتاز والخدمة رائعة",
  "language": "ar"
}
```

**الاستجابة (200):**
```json
{
  "sentiment": "positive",
  "score": 0.95,
  "aspects": [
    {"aspect": "food", "sentiment": "positive"},
    {"aspect": "service", "sentiment": "positive"}
  ]
}
```

---

## 8. تحليل سلوك العملاء

```
POST /api/ai/analyze/customer-behavior
Authorization: Bearer <token>
```

**Request:**
```json
{
  "customer_id": "uuid",
  "time_range": "30d"
}
```

**الاستجابة (200):**
```json
{
  "visit_frequency": "3 مرات/شهر",
  "avg_order_value": 1500,
  "preferred_items": ["كبسة لحم", "شوربة"],
  "preferred_time": "12:00-13:00"
}
```

---

## الأخطاء الشائعة

| الكود | الرسالة | السبب |
|-------|---------|-------|
| 400 | Invalid request body | بيانات ناقصة |
| 401 | Unauthorized | عدم المصادقة |
| 413 | File too large | الصورة كبيرة جداً |
| 422 | Unprocessable entity | الصورة غير واضحة |
| 429 | Rate limit exceeded | تجاوز حد الطلبات |
| 500 | Internal server error | خطأ في الخادم |
| 503 | AI service unavailable | خدمة الذكاء الاصطناعي غير متاحة |
