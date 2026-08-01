# نظام الذكاء الاصطناعي - AI Features

## نظرة عامة
نظام ذكاء اصطناعي متكامل للمطعم يتضمن شات بوت للعملاء، تحليل القائمة، تحليل الفواتير، وتوصيات ذكية.

## هيكل الباكند (Go)

```
backend/
├── internal/
│   ├── ai/
│   │   ├── handler.go            # معالجات HTTP
│   │   ├── service.go            # منطق الأعمال
│   │   ├── repository.go         # التعامل مع قاعدة البيانات
│   │   ├── models.go             # نماذج البيانات
│   │   ├── chatbot.go            # الشات بوت
│   │   ├── menu_analyzer.go      # محلل القائمة
│   │   ├── receipt_analyzer.go   # محلل الفواتير
│   │   └── recommender.go        # الموصي
│   ├── nlp/
│   │   ├── parser.go             # محلل اللغة الطبيعية
│   │   ├── intent.go             # تحديد النية
│   │   └── entity.go             # استخراج الكيانات
│   └── vision/
│       ├── ocr.go                # التعرف على النصوص
│       ├── image.go              # تحليل الصور
│       └── receipt.go            # تحليل الفواتير
├── pkg/
│   ├── openai/
│   │   ├── client.go             # عميل OpenAI
│   │   ├── chat.go               # المحادثات
│   │   └── embeddings.go         # التضمينات
│   ├── ml/
│   │   ├── model.go              # النماذج
│   │   └── prediction.go         # التوقعات
│   └── vector/
│       ├── store.go              # التخزين
│       └── search.go             # البحث
└── main.go
```

## 1. شات بوت المطعم (Restaurant Chatbot)

### نقاط النهاية
```
# محادثة مع الشات بوت
POST /api/v1/ai/chat
Authorization: Bearer <token>

{
  "message": "ما هي أطباق اليوم؟",
  "context": {
    "user_id": "uuid",
    "conversation_id": "uuid",
    "language": "ar"
  }
}

Response:
{
  "reply": "أطباق اليوم هي:
1. كباب لحم بالخضار - 800 دج
2. شاورما دجاج - 600 دج
3. سلطة سيزر - 500 دج

هل تريد أن أضيف طلباً؟",
  "intent": "menu_inquiry",
  "entities": ["today_menu"],
  "suggestions": ["أضف كباب", "عرض القائمة الكاملة"]
}

# إنشاء محادثة جديدة
POST /api/v1/ai/chat/conversation
Authorization: Bearer <token>

# سجل المحادثات
GET /api/v1/ai/chat/history/:conversation_id
Authorization: Bearer <token>

# تحليل المحادثات
GET /api/v1/ai/chat/analytics
Authorization: Bearer <token>
```

## 2. محلل القائمة (Menu Analyzer)

### نقاط النهاية
```
# تحليل صورة القائمة
POST /api/v1/ai/menu/analyze
Authorization: Bearer <token>
Content-Type: multipart/form-data

image: [صورة القائمة]

Response:
{
  "items": [
    {
      "name": "كبسة لحم",
      "name_ar": "كبسة لحم",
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

# استخراج النص من صورة
POST /api/v1/ai/menu/ocr
Authorization: Bearer <token>

# تحليل أسعار المنافسين
POST /api/v1/ai/menu/competitive-analysis
Authorization: Bearer <token>

{
  "items": [
    {"name": "كبسة لحم", "price": 1200}
  ]
}

# تحسين وصف القائمة
POST /api/v1/ai/menu/optimize-descriptions
Authorization: Bearer <token>

{
  "items": [
    {
      "name": "كبسة لحم",
      "description": "أرز مع لحم"
    }
  ]
}
```

## 3. محلل الفواتير (Receipt Analyzer)

### نقاط النهاية
```
# تحليل فاتورة
POST /api/v1/ai/receipt/analyze
Authorization: Bearer <token>
Content-Type: multipart/form-data

image: [صورة الفاتورة]

Response:
{
  "receipt_number": "INV-001",
  "date": "2024-01-15",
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

# تحليل مبيعات الفواتير
POST /api/v1/ai/receipt/analyze-sales
Authorization: Bearer <token>

{
  "receipts": ["base64_image1", "base64_image2"]
}

# مقارنة الفواتير
POST /api/v1/ai/receipt/compare
Authorization: Bearer <token>

# استخراج بيانات الفاتورة
POST /api/v1/ai/receipt/extract
Authorization: Bearer <token>

{
  "receipt_text": "فاتورة مبيعات..."
}
```

## 4. التوصيات الذكية (Smart Recommendations)

### نقاط النهاية
```
# توصيات للعميل
POST /api/v1/ai/recommendations/customer
Authorization: Bearer <token>

{
  "customer_id": "uuid",
  "order_history": [...],
  "preferences": [...]
}

Response:
{
  "recommendations": [
    {
      "item_id": "uuid",
      "name": "كبسة لحم",
      "reason": "يُفضل الأطباق اللحمية",
      "confidence": 0.85
    }
  ]
}

# توصيات للقائمة
GET /api/v1/ai/recommendations/menu
Authorization: Bearer <token>

# توصيات للمخزون
GET /api/v1/ai/recommendations/inventory
Authorization: Bearer <token>

# تحليل سلوك العملاء
POST /api/v1/ai/analyze/customer-behavior
Authorization: Bearer <token>

{
  "customer_id": "uuid",
  "time_range": "30d"
}

# توقع المبيعات
POST /api/v1/ai/predict/sales
Authorization: Bearer <token>

{
  "period": "next_week",
  "factors": ["weather", "holidays", "promotions"]
}
```

## 5. تحليل المشاعر (Sentiment Analysis)

### نقاط النهاية
```
# تحليل تقييم العميل
POST /api/v1/ai/sentiment/analyze
Authorization: Bearer <token>

{
  "text": "الطعام ممتاز والخدمة رائعة",
  "language": "ar"
}

Response:
{
  "sentiment": "positive",
  "score": 0.95,
  "aspects": [
    {"aspect": "food", "sentiment": "positive"},
    {"aspect": "service", "sentiment": "positive"}
  ]
}

# تحليل الملاحظات
POST /api/v1/ai/sentiment/batch
Authorization: Bearer <token>

# ملخص الملاحظات
GET /api/v1/ai/sentiment/summary
Authorization: Bearer <token>
```

## قاعدة البيانات (Schema)

```sql
-- جدول المحادثات
CREATE TABLE ai_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    telegram_user_id UUID REFERENCES telegram_users(id),
    channel VARCHAR(50) NOT NULL,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- جدول رسائل المحادثة
CREATE TABLE ai_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES ai_conversations(id),
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    intent VARCHAR(100),
    entities JSONB,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول تحليل القائمة
CREATE TABLE menu_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    image_url TEXT,
    extracted_items JSONB,
    suggestions JSONB,
    confidence DECIMAL(3,2),
    analyzed_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول تحليل الفواتير
CREATE TABLE receipt_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    image_url TEXT,
    receipt_data JSONB,
    total_amount DECIMAL(10,2),
    confidence DECIMAL(3,2),
    analyzed_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول التوصيات
CREATE TABLE ai_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    recommendation_type VARCHAR(50) NOT NULL,
    item_id UUID,
    reason TEXT,
    confidence DECIMAL(3,2),
    was_accepted BOOLEAN,
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول تحليل المشاعر
CREATE TABLE sentiment_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source VARCHAR(50) NOT NULL,
    source_id UUID,
    text TEXT NOT NULL,
    sentiment VARCHAR(20) NOT NULL,
    score DECIMAL(3,2),
    aspects JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- جدول النماذج المدربة
CREATE TABLE ai_models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_name VARCHAR(100) NOT NULL,
    model_type VARCHAR(50) NOT NULL,
    version VARCHAR(20),
    training_data JSONB,
    metrics JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- فهارس
CREATE INDEX idx_conversations_user ON ai_conversations(user_id);
CREATE INDEX idx_messages_conversation ON ai_messages(conversation_id);
CREATE INDEX idx_messages_intent ON ai_messages(intent);
CREATE INDEX idx_recommendations_user ON ai_recommendations(user_id);
CREATE INDEX idx_sentiment_source ON sentiment_analyses(source, source_id);
```

## مكونات الواجهة الأمامية

### المكونات الرئيسية
```
frontend/
├── components/
│   ├── ai/
│   │   ├── ChatBot.tsx            # الشات بوت
│   │   ├── ChatMessage.tsx        # رسالة المحادثة
│   │   ├── ChatInput.tsx          # مدخل المحادثة
│   │   ├── MenuAnalyzer.tsx       # محلل القائمة
│   │   ├── ReceiptAnalyzer.tsx    # محلل الفواتير
│   │   ├── Recommendations.tsx    # التوصيات
│   │   ├── SentimentChart.tsx     # رسم المشاعر
│   │   ├── AIInsights.tsx         # رؤى ذكية
│   │   └── PredictionChart.tsx    # رسم التوقعات
│   └── common/
│       ├── ImageUpload.tsx        # رفع الصور
│       └── ConfidenceBadge.tsx    # شارة الثقة
├── pages/
│   └── ai/
│       ├── index.tsx              # لوحة تحكم AI
│       ├── chat.tsx               # الشات بوت
│       ├── menu-analysis.tsx      # تحليل القائمة
│       ├── receipt-analysis.tsx   # تحليل الفواتير
│       ├── recommendations.tsx    # التوصيات
│       └── insights.tsx           # الرؤى الذكية
├── hooks/
│   ├── useChatbot.ts              # هوك الشات بوت
│   ├── useMenuAnalysis.ts         # هوك تحليل القائمة
│   ├── useReceiptAnalysis.ts      # هوك تحليل الفواتير
│   └── useRecommendations.ts      # هوك التوصيات
└── stores/
    └── aiStore.ts                 # إدارة الحالة
```

## تدفق العمل

```
┌─────────────────────────────────────────────────────────┐
│                    تدفق الشات بوت                        │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐
│  │ رسالة   │──▶│ تحليل   │──▶│ تحديد   │──▶│ إنشاء   │
│  │ المستخدم│    │ اللغة   │    │ النية   │    │ الرد    │
│  └─────────┘    └─────────┘    └─────────┘    └─────────┘
│                                              │
│                                              ▼
│  ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐
│  │ إرسال   │◀──│ تنسيق    │◀──│ جلب     │◀──│ تنفيذ   │
│  │ الرد    │    │ الرد    │    │ البيانات│    │ الأمر   │
│  └─────────┘    └─────────┘    └─────────┘    └─────────┘
│                                                         │
└─────────────────────────────────────────────────────────┘
```

## أمثلة على التفاعل

### شات بوت - سؤال عن القائمة
```
العميل: ما هي أطباق اليوم؟

الشات بوت: 🍽️ أطباق اليوم هي:

🥩 المشويات
• كباب لحم بالخضار - 800 دج ⭐
• شاورما دجاج - 600 دج

🥗 السلطات
• سلطة سيزر - 500 دج
• سلطة يونانية - 400 دج

⏰ آخر طلب: 21:00

هل تريد أن أضيف طلباً؟
```

### تحليل القائمة
```
الصورة: [صورة قائمة مكتوبة]

التحليل:
✅ تم استخراج 15 طبق
✅ تم تحديد 4 فئات
✅ الأسعار: 400 - 1500 دج

الاقتراحات:
➕ إضافة "كبسة لحم" إلى القائمة
📝 تحسين وصف "سلطة سيزر"
💰 مراجعة سعر "لحم مشلي"
```

### تحليل الفاتورة
```
الصورة: [صورة فاتورة]

التحليل:
📋 رقم الفاتورة: INV-001
📅 التاريخ: 2024-01-15
🍽️ الأطباق: 3
💰 المجموع: 2,640 دج

التفاصيل:
• 2x كبسة لحم - 2,400 دج
• 1x سلطة سيزر - 500 دج
• ضريبة 10% - 240 دج
```

## إعدادات AI

### إعدادات OpenAI
| الإعداد | الوصف | القيمة الافتراضية |
|---------|-------|-------------------|
| `api_key` | مفتاح API | - |
| `model` | النموذج المستخدم | gpt-4 |
| `temperature` | درجة الإبداع | 0.7 |
| `max_tokens` | الحد الأقصى للرمزات | 2000 |

### إعدادات التحليل
| الإعداد | الوصف | القيمة الافتراضية |
|---------|-------|-------------------|
| `ocr_accuracy` | دقة OCR | 0.9 |
| `sentiment_threshold` | عتبة المشاعر | 0.7 |
| `recommendation_limit` | حد التوصيات | 5 |

## حدود الاستخدام

### الحدود اليومية
| الميزة | الحد المجاني | الحد المدفوع |
|--------|-------------|-------------|
| رسائل الشات بوت | 100 | غير محدود |
| تحليل القائمة | 10 | غير محدود |
| تحليل الفواتير | 20 | غير محدود |
| التوصيات | 50 | غير محدود |

### الأداء
- **زمن الاستجابة**: < 2 ثانية
- **دقة التحليل**: > 90%
- **توفر النظام**: 99.9%
