# نظام التوصيل - Database Schema

## نظرة عامة

Schema قاعدة البيانات لنظام التوصيل والسائقين والتعيينات.

---

## الجداول

### delivery_drivers
سائقو التوصيل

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

CREATE INDEX idx_delivery_drivers_restaurant ON public.delivery_drivers(restaurant_id);
CREATE INDEX idx_delivery_drivers_chat ON public.delivery_drivers(telegram_chat_id);

-- فريد: سائق واحد لكل مطعم لكل معرف تلجرام
CREATE UNIQUE INDEX uniq_delivery_drivers_restaurant_chat
  ON public.delivery_drivers(restaurant_id, telegram_chat_id)
  WHERE telegram_chat_id IS NOT NULL;
```

---

### delivery_assignments
تعيينات التوصيل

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

-- فهرس للتعيينات المعلقة (لم يُؤكّد بعد)
CREATE INDEX idx_delivery_assignments_pending
  ON public.delivery_assignments(confirmed_at, claimed_at)
  WHERE confirmed_at IS NULL;
```

---

### order_telegram_messages
رسائل الطلب على التلجرام

```sql
CREATE TABLE public.order_telegram_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  chat_id bigint NOT NULL,
  message_id bigint NOT NULL,
  kind text NOT NULL DEFAULT 'new_order',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_tg_msgs_order ON public.order_telegram_messages(order_id);
```

---

### orders (أعمدة التوصيل)

```sql
-- أعمدة مُضافة للطلبات لدعم التوصيل
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS order_type text NOT NULL DEFAULT 'dine_in';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_name text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_phone text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_address text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS assigned_driver_chat_id bigint;

-- order_type: 'dine_in', 'takeaway', 'delivery'
CREATE INDEX IF NOT EXISTS idx_orders_order_type ON public.orders(order_type);
```

---

### restaurants (أعمدة التوصيل)

```sql
-- أعمدة مُضافة للمطاعم لدعم التوصيل
ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS delivery_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS delivery_token text UNIQUE,
  ADD COLUMN IF NOT EXISTS takeaway_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS takeaway_token text UNIQUE;

CREATE INDEX IF NOT EXISTS idx_restaurants_delivery_token ON public.restaurants(delivery_token);
```

---

## العلاقات

```
restaurants ──1:N──► delivery_drivers
restaurants ──1:N──► delivery_assignments
orders ──1:1──► delivery_assignments
delivery_drivers ──1:N──► delivery_assignments
orders ──1:N──► order_telegram_messages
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

-- رسائل التلجرام: service_role فقط (لا توجد سياسات للمستخدمين العاديين)
```

---

## ملاحظات تقنية

### تدفق التوصيل

```
1. الزبون يطلب توصيل (order_type = 'delivery')
2. النظام يرسل رسالة لبوت التلجرام للمطعم
3. السائق يقبل الطلب عبر البوت
4. يتم إنشاء delivery_assignment
5. السائق يؤكد التوصيل
6. يتم تحديث حالة الطلب
```

### ربط السائق

كل سائق له `link_token` فريد. عند ربط حساب السائق بالبوت، يتم حفظ `telegram_chat_id` لتمكين إرسال الرسائل له.

### المتابعة التلقائية

النظام يدعم متابعة تلقائية للطلبات غير المؤكدة:
- `last_followup_at` - آخر متابعة
- `followup_count` - عدد المتابعات
- `owner_alerted` - تم إشعار المالك
