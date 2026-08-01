# نظام الكاشي - Database Schema

## نظرة عامة

Schema قاعدة البيانات لنظام الكاشي وجلسات الدخول.

---

## الجداول

### cashier_credentials
بيانات دخول الكاشي (PIN)

```sql
CREATE TABLE public.cashier_credentials (
  restaurant_id uuid PRIMARY KEY,
  pin_hash text NOT NULL,
  pin_salt text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

---

### cashier_sessions
جلسات الكاشي

```sql
CREATE TABLE public.cashier_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  token text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked boolean NOT NULL DEFAULT false
);

CREATE INDEX cashier_sessions_token_idx ON public.cashier_sessions(token);
```

---

### cashier_login_attempts
محاولات دخول الكاشي الفاشلة

```sql
CREATE TABLE public.cashier_login_attempts (
  restaurant_id uuid PRIMARY KEY,
  failed_count int NOT NULL DEFAULT 0,
  locked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

---

### orders (الكاشي يتعامل مع الطلبات للدفع)

```sql
-- الكاشي يقرأ الطلبات ويحدّث حالتها إلى 'paid'
CREATE TYPE public.order_status AS ENUM ('new', 'preparing', 'ready', 'paid');
```

---

## العلاقات

```
restaurants ──1:1──► cashier_credentials
restaurants ──1:N──► cashier_sessions
restaurants ──1:1──► cashier_login_attempts
restaurants ──1:N──► orders
```

---

## RLS Policies

```sql
-- المالك يقرأ بيانات الكاشي
CREATE POLICY "owners check own credentials"
  ON public.cashier_credentials FOR SELECT TO authenticated
  USING (public.user_owns_restaurant(restaurant_id));

-- المالك يقرأ جلسات الكاشي
CREATE POLICY "owners read cashier_sessions"
  ON public.cashier_sessions FOR SELECT TO authenticated
  USING (public.user_owns_restaurant(restaurant_id));

-- المالك يحذف جلسات الكاشي
CREATE POLICY "owners delete cashier_sessions"
  ON public.cashier_sessions FOR DELETE TO authenticated
  USING (public.user_owns_restaurant(restaurant_id));

-- المالك يقرأ محاولات الدخول
CREATE POLICY "owners read attempts"
  ON public.cashier_login_attempts FOR SELECT TO authenticated
  USING (public.user_owns_restaurant(restaurant_id));

-- أعضاء المطعم يقرأون الطلبات
CREATE POLICY "members read orders"
  ON public.orders FOR SELECT TO authenticated
  USING (public.user_has_restaurant_access(restaurant_id));

-- أعضاء المطعم يحدّثون الطلبات
CREATE POLICY "staff update orders"
  ON public.orders FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), restaurant_id, 'staff'))
  WITH CHECK (public.has_role(auth.uid(), restaurant_id, 'staff'));
```

---

## ملاحظات تقنية

### إعدادات الخزينة

النظام يدعم إدارة الخزينة من خلال:
- `cashier_enabled` في جدول `restaurants` لتفعيل/تعطيل نظام الكاشي
- `cashier_pin_hash` و `cashier_pin_salt` في جدول `cashier_credentials` لتخزين PIN بشكل آمن

### تدفق الدفع

```
1. الكاشي يسجل الدخول بالـ PIN
2. يجلب الطلبات الجاهزة (status = 'ready')
3. يؤكد الدفع (status → 'paid')
4. عند الدفع، يتم خصم المخزون تلقائياً عبر trigger
```

### حماية PIN

- الـ PIN يُخزّن بشكل مُشفّر (hash + salt)
- لا يمكن قراءته من قاعدة البيانات حتى من المالك
- يتم التحقق منه فقط عبر دالة مخصصة
