# نظام الذكاء الاصطناعي - Database Schema

## نظرة عامة

Schema قاعدة البيانات لنظام الذكاء الاصطناعي. يستخدم النظام جداول مخصصة لتخزين المحادثات والتحليلات والتوصيات.

---

## الجداول

### ai_conversations
المحادثات

```sql
CREATE TABLE public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  restaurant_id uuid NOT NULL,
  channel text NOT NULL DEFAULT 'web',
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_conversations_user ON public.ai_conversations(user_id);
CREATE INDEX idx_conversations_restaurant ON public.ai_conversations(restaurant_id);
```

---

### ai_messages
رسائل المحادثة

```sql
CREATE TABLE public.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content text NOT NULL,
  intent text,
  entities jsonb,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_messages_conversation ON public.ai_messages(conversation_id);
CREATE INDEX idx_messages_intent ON public.ai_messages(intent);
```

---

### menu_analyses
تحليلات القائمة

```sql
CREATE TABLE public.menu_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  image_url text,
  extracted_items jsonb,
  suggestions jsonb,
  confidence numeric(3,2),
  analyzed_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_menu_analyses_restaurant ON public.menu_analyses(restaurant_id);
```

---

### receipt_analyses
تحليلات الفواتير

```sql
CREATE TABLE public.receipt_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  image_url text,
  receipt_data jsonb,
  total_amount numeric(10,2),
  confidence numeric(3,2),
  analyzed_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_receipt_analyses_restaurant ON public.receipt_analyses(restaurant_id);
```

---

### ai_recommendations
التوصيات

```sql
CREATE TABLE public.ai_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  user_id uuid REFERENCES auth.users(id),
  recommendation_type text NOT NULL,
  item_id uuid,
  reason text,
  confidence numeric(3,2),
  was_accepted boolean,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_recommendations_user ON public.ai_recommendations(user_id);
CREATE INDEX idx_recommendations_restaurant ON public.ai_recommendations(restaurant_id);
```

---

### sentiment_analyses
تحليلات المشاعر

```sql
CREATE TABLE public.sentiment_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  source text NOT NULL,
  source_id uuid,
  text text NOT NULL,
  sentiment text NOT NULL,
  score numeric(3,2),
  aspects jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_sentiment_restaurant ON public.sentiment_analyses(restaurant_id);
CREATE INDEX idx_sentiment_source ON public.sentiment_analyses(source, source_id);
```

---

## العلاقات

```
restaurants ──1:N──► ai_conversations
auth.users ──1:N──► ai_conversations
ai_conversations ──1:N──► ai_messages
restaurants ──1:N──► menu_analyses
restaurants ──1:N──► receipt_analyses
restaurants ──1:N──► ai_recommendations
restaurants ──1:N──► sentiment_analyses
```

---

## RLS Policies

```sql
-- المحادثات: المستخدم يقرأ ويدير محادثاته
CREATE POLICY "users manage own conversations"
  ON public.ai_conversations FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- الرسائل: عبر المحادثة
CREATE POLICY "users read conversation messages"
  ON public.ai_messages FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.ai_conversations c
    WHERE c.id = conversation_id AND c.user_id = auth.uid()
  ));

-- تحليلات القائمة: المالك يدير
CREATE POLICY "owner manages menu_analyses"
  ON public.menu_analyses FOR ALL TO authenticated
  USING (user_owns_restaurant(restaurant_id))
  WITH CHECK (user_owns_restaurant(restaurant_id));

-- تحليلات الفواتير: المالك يدير
CREATE POLICY "owner manages receipt_analyses"
  ON public.receipt_analyses FOR ALL TO authenticated
  USING (user_owns_restaurant(restaurant_id))
  WITH CHECK (user_owns_restaurant(restaurant_id));

-- التوصيات: المالك يقرأ
CREATE POLICY "owner reads recommendations"
  ON public.ai_recommendations FOR SELECT TO authenticated
  USING (user_owns_restaurant(restaurant_id));

-- تحليلات المشاعر: المالك يقرأ
CREATE POLICY "owner reads sentiment_analyses"
  ON public.sentiment_analyses FOR SELECT TO authenticated
  USING (user_owns_restaurant(restaurant_id));
```

---

## ملاحظات تقنية

### تخزين البيانات

- **JSONB**: يُستخدم لتخزين البيانات غير المحددة (كالتحليلات والتوصيات)
- **UUID**: المعرفات الفريدة لكل جدول
- **TIMESTAMPTZ**: التوقيت مع المنطقة الزمنية

### الأداء

- فهارس على `user_id` و `restaurant_id` لتسريع الاستعلامات
- فهارس على `intent` لتحليل المحادثات
- فهارس على `source` و `source_id` لتحليلات المشاعر
