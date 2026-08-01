# نظام التلجرام - Database Schema

## نظرة عامة

Schema قاعدة البيانات لتكامل التلجرام. يخزن النظام رموز البوت وبيانات المستخدمين والرسائل في جدول `restaurants` وجداول مساعدة.

---

## الجداول

### restaurants (أعمدة التلجرام)

```sql
-- أعمدة التلجرام في جدول المطعم
ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS telegram_bot_token text,
  ADD COLUMN IF NOT EXISTS telegram_bot_username text,
  ADD COLUMN IF NOT EXISTS telegram_chat_id bigint,
  ADD COLUMN IF NOT EXISTS telegram_link_token text,
  ADD COLUMN IF NOT EXISTS telegram_username text;

-- أعمدة بوت الملخص
ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS summary_bot_token text,
  ADD COLUMN IF NOT EXISTS summary_bot_username text,
  ADD COLUMN IF NOT EXISTS summary_chat_id bigint,
  ADD COLUMN IF NOT EXISTS summary_username text,
  ADD COLUMN IF NOT EXISTS summary_link_token text;

CREATE INDEX IF NOT EXISTS idx_restaurants_telegram_link_token
  ON public.restaurants(telegram_link_token);
```

---

### delivery_drivers
سائقو التوصيل (مرتبطين بالتلجرام)

```sql
CREATE TABLE public.delivery_drivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  telegram_chat_id bigint,
  telegram_username text,
  display_name text NOT NULL,
  link_token text UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_delivery_drivers_restaurant
  ON public.delivery_drivers(restaurant_id);
CREATE INDEX idx_delivery_drivers_chat
  ON public.delivery_drivers(telegram_chat_id);
```

---

### delivery_assignments
تعيينات التوصيل (مرتبطة بالتلجرام)

```sql
CREATE TABLE public.delivery_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE,
  restaurant_id uuid NOT NULL,
  driver_chat_id bigint NOT NULL,
  driver_id uuid,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz,
  last_followup_at timestamptz,
  followup_count integer NOT NULL DEFAULT 0,
  owner_alerted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_delivery_assignments_pending
  ON public.delivery_assignments(confirmed_at, claimed_at)
  WHERE confirmed_at IS NULL;
```

---

### order_telegram_messages
رسائل الطلبات على التلجرام

```sql
CREATE TABLE public.order_telegram_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  chat_id bigint NOT NULL,
  message_id bigint NOT NULL,
  kind text NOT NULL DEFAULT 'new_order',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_tg_msgs_order
  ON public.order_telegram_messages(order_id);
```

---

## العلاقات

```
restaurants ──1:N──► delivery_drivers
restaurants ──1:N──► delivery_assignments
orders ──1:1──► delivery_assignments
orders ──1:N──► order_telegram_messages
delivery_drivers ──1:N──► delivery_assignments
```

---

## RLS Policies

```sql
-- السائقين: المالك يدير
CREATE POLICY "owner manages drivers"
  ON public.delivery_drivers
  FOR ALL TO authenticated
  USING (user_owns_restaurant(restaurant_id))
  WITH CHECK (user_owns_restaurant(restaurant_id));

-- التعيينات: المالك يقرأ
CREATE POLICY "owner reads assignments"
  ON public.delivery_assignments
  FOR SELECT TO authenticated
  USING (user_owns_restaurant(restaurant_id));

-- رسائل التلجرام: service_role فقط
-- (لا توجد سياسات للمستخدمين العاديين)
```

---

## ملاحظات تقنية

### حماية الرموز الحساسة

```sql
-- منع قراءة رموز البوت من قبل المستخدمين العاديين
REVOKE SELECT (
  telegram_bot_token,
  summary_bot_token,
  telegram_link_token,
  summary_link_token,
  delivery_token,
  takeaway_token
) ON public.restaurants FROM authenticated, anon;
```

النظام يستخدم `service_role` للوصول إلى هذه الرموز فقط.

### تدفق ربط الحساب

```
1. المالك ينشئ بوت التلجرام
2. يحفظ التوكن في الإعدادات
3. يتم توليد link_token فريد
4. الزبون/السائق يرسل /start للبوت
5. يتم ربط الحساب بـ telegram_chat_id
6. يمكن إرسال الرسائل للحساب
```
