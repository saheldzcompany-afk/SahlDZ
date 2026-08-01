# نظام النادل - Database Schema

## نظرة عامة

Schema قاعدة البيانات لنظام النادل والطاولات والإشعارات.

---

## الجداول

### tables
الطاولات

```sql
CREATE TABLE public.tables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE NOT NULL,
  table_number int NOT NULL,
  qr_token text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, table_number)
);

CREATE INDEX tables_restaurant_id_idx ON public.tables(restaurant_id);
CREATE INDEX tables_qr_token_idx ON public.tables(qr_token);
```

---

### notifications
إشعارات النظام

```sql
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  kind text NOT NULL,
  title text NOT NULL,
  body text,
  order_id uuid,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_restaurant_unread
  ON public.notifications (restaurant_id, created_at DESC)
  WHERE read_at IS NULL;
```

---

### orders (النادل يقرأ الطلبات)

```sql
-- النادل يقرأ الطلبات ويحدّثها
CREATE TYPE public.order_status AS ENUM ('new', 'preparing', 'ready', 'paid');

-- الأعمدة المستخدمة من النادل:
-- assigned_waiter_id → تعيين النادل للطلب
-- table_id → رقم الطاولة
-- status → حالة الطلب
```

---

### waiter_credentials
بيانات دخول النادل (PIN)

```sql
CREATE TABLE public.waiter_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name text NOT NULL,
  pin_hash text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

---

### waiter_sessions
جلسات النادل

```sql
CREATE TABLE public.waiter_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  waiter_id uuid NOT NULL REFERENCES public.waiter_credentials(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked boolean NOT NULL DEFAULT false
);
```

---

## العلاقات

```
restaurants ──1:N──► tables
restaurants ──1:N──► notifications
orders ──1:N──► notifications
restaurants ──1:N──► orders
tables ──1:N──► orders
restaurants ──1:N──► waiter_credentials
waiter_credentials ──1:N──► waiter_sessions
```

---

## Realtime

```sql
-- الطاولات تُحدّث لحظياً
ALTER PUBLICATION supabase_realtime ADD TABLE public.tables;
ALTER TABLE public.tables REPLICA IDENTITY FULL;

-- الطلبات تُحدّث لحظياً
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER TABLE public.orders REPLICA IDENTITY FULL;

-- الإشعارات تُحدّث لحظياً
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
```

---

## RLS Policies

```sql
-- الطاولات: المالك يدير
CREATE POLICY "owner manages tables"
  ON public.tables FOR ALL TO authenticated
  USING (public.user_owns_restaurant(restaurant_id))
  WITH CHECK (public.user_owns_restaurant(restaurant_id));

-- الطلبات: أعضاء المطعم يقرأون
CREATE POLICY "members read orders"
  ON public.orders FOR SELECT TO authenticated
  USING (public.user_has_restaurant_access(restaurant_id));

-- أعضاء المطعم يحدّثون الطلبات
CREATE POLICY "staff update orders"
  ON public.orders FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), restaurant_id, 'staff'))
  WITH CHECK (public.has_role(auth.uid(), restaurant_id, 'staff'));

-- الإشعارات: المالك يقرأ ويحدّث
CREATE POLICY "owner reads notifications"
  ON public.notifications FOR SELECT TO authenticated
  USING (user_owns_restaurant(restaurant_id));

CREATE POLICY "owner updates notifications"
  ON public.notifications FOR UPDATE TO authenticated
  USING (user_owns_restaurant(restaurant_id))
  WITH CHECK (user_owns_restaurant(restaurant_id));

CREATE POLICY "owner deletes notifications"
  ON public.notifications FOR DELETE TO authenticated
  USING (user_owns_restaurant(restaurant_id));
```

---

## ملاحظات تقنية

### رموز QR

كل طاولة لها `qr_token` فريد يُستخدم للزبائن لعرض القائمة وطلب الطعام. يتم توليده تلقائياً عند إنشاء الطاولة.

### حالات الطاولة

النظام يحدد حالة الطاولة تلقائياً بناءً على الطلبات النشطة:
- **فارغة**: لا يوجد طلب نشط
- **مشغولة**: يوجد طلب نشط (status != 'paid')
