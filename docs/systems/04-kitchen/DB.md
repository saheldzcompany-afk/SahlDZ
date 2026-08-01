# نظام المطبخ - Database Schema

## نظرة عامة

Schema قاعدة البيانات لشاشة المطبخ. يستخدم النظام جدول الطلبات الرئيسي (`orders`) مع حالات محددة للمطبخ.

---

## الجداول المستخدمة

### orders (المطبخ يقرأ ويحدّث الحالة)

```sql
CREATE TYPE public.order_status AS ENUM ('new', 'preparing', 'ready', 'paid');

-- الحالات المستخدمة في المطبخ:
-- 'new'       → طلب جديد (يظهر بلون أزرق)
-- 'preparing' → قيد التحضير (يظهر بلون أصفر)
-- 'ready'     → جاهز للتقديم (يظهر بلون أخضر)
```

---

### order_items (عناصر الطلب)

```sql
-- يُستخدم لعرض تفاصيل العناصر التي تحتاج تحضير
CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  menu_item_id uuid REFERENCES public.menu_items(id) ON DELETE SET NULL,
  name_snapshot text NOT NULL,
  price_snapshot numeric(10,2) NOT NULL,
  quantity int NOT NULL CHECK (quantity > 0)
);
```

---

### individual_chef_credentials
بيانات الدخول للطهاة الأفراد

```sql
CREATE TABLE public.individual_chef_credentials (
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

### individual_chef_sessions
جلسات الطهاة

```sql
CREATE TABLE public.individual_chef_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chef_id uuid NOT NULL REFERENCES public.individual_chef_credentials(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked boolean NOT NULL DEFAULT false
);
```

---

### notifications
إشعارات المطبخ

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

## العلاقات

```
restaurants ──1:N──► orders
orders ──1:N──► order_items
menu_items ──1:N──► order_items
restaurants ──1:N──► individual_chef_credentials
individual_chef_credentials ──1:N──► individual_chef_sessions
restaurants ──1:N──► notifications
orders ──1:N──► notifications
```

---

## Realtime

```sql
-- الطلبات تُحدّث لحظياً في شاشة المطبخ
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER TABLE public.orders REPLICA IDENTITY FULL;

-- الإشعارات تُحدّث لحظياً
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
```

---

## RLS Policies

```sql
-- الطهاة يقرأون الطلبات عبر جلساتهم
CREATE POLICY "members read orders"
  ON public.orders FOR SELECT TO authenticated
  USING (public.user_has_restaurant_access(restaurant_id));

-- أعضاء المطعم يحدّثون حالة الطلبات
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
```

---

## ملاحظات تقنية

### الأولوية والألوان في الواجهة

| الحالة | اللون | الوصف |
|--------|-------|-------|
| `new` | أزرق | طلب جديد لم يبدأ تحضيره |
| `preparing` | أصفر | قيد التحضير |
| `ready` | أخضر | جاهز للتقديم |

### تحديث الحالة عبر WebSocket

عند تحديث حالة الطلب، يُرسل النظام رسالة WebSocket لجميع الأجهزة المتصلة في المطبخ بشكل لحظي.
