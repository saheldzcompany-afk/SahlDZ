# لوحة التحكم - Database Schema

## نظرة عامة

Schema قاعدة البيانات للوحة التحكم الإدارية. يستخدم النظام الجداول الموجودة في الأنظمة الأخرى مع بعض الجداول الإضافية.

---

## الجداول

### complaints
شكاوى الزبائن

```sql
CREATE TABLE public.complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  customer_name text,
  customer_phone text,
  type text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  resolution_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_complaints_restaurant ON public.complaints(restaurant_id, status);
```

---

### notifications
الإشعارات الإدارية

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

### reviews
تقييمات الزبائن

```sql
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE NOT NULL,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  redirected_to_google boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX reviews_restaurant_id_idx ON public.reviews(restaurant_id);
```

---

### restaurants (إعدادات المطعم)

```sql
-- الأعمدة الإدارية في جدول المطعم
ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS setup_completed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS splash_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS splash_always_show boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cover_image_url text,
  ADD COLUMN IF NOT EXISTS cover_video_url text,
  ADD COLUMN IF NOT EXISTS cover_type text NOT NULL DEFAULT 'image',
  ADD COLUMN IF NOT EXISTS tagline text,
  ADD COLUMN IF NOT EXISTS splash_description text,
  ADD COLUMN IF NOT EXISTS features jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS instagram_url text,
  ADD COLUMN IF NOT EXISTS facebook_url text,
  ADD COLUMN IF NOT EXISTS whatsapp_number text,
  ADD COLUMN IF NOT EXISTS brand_color text,
  ADD COLUMN IF NOT EXISTS google_maps_review_url text,
  ADD COLUMN IF NOT EXISTS delivery_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS takeaway_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cashier_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS daily_summary_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS daily_summary_last_sent_for date;
```

---

## Views مفيدة

### ملخص المبيعات اليومية

```sql
CREATE OR REPLACE VIEW daily_sales_summary AS
SELECT
  restaurant_id,
  DATE(created_at AT TIME ZONE 'Africa/Algiers') AS sale_date,
  COUNT(*) AS total_orders,
  SUM(total) AS total_sales,
  AVG(total) AS avg_order_value,
  COUNT(CASE WHEN status = 'paid' THEN 1 END) AS paid_orders,
  COUNT(CASE WHEN status != 'paid' THEN 1 END) AS pending_orders
FROM orders
GROUP BY restaurant_id, DATE(created_at AT TIME ZONE 'Africa/Algiers');
```

---

### أفضل الأطباق

```sql
CREATE OR REPLACE VIEW top_menu_items AS
SELECT
  oi.menu_item_id,
  mi.name AS item_name,
  o.restaurant_id,
  COUNT(*) AS orders_count,
  SUM(oi.price_snapshot * oi.quantity) AS total_revenue
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
JOIN menu_items mi ON mi.id = oi.menu_item_id
WHERE o.status = 'paid'
GROUP BY oi.menu_item_id, mi.name, o.restaurant_id
ORDER BY total_revenue DESC;
```

---

## العلاقات

```
restaurants ──1:N──► complaints
restaurants ──1:N──► notifications
restaurants ──1:N──► reviews
restaurants ──1:N──► orders
orders ──1:N──► reviews
```

---

## Realtime

```sql
-- الإشعارات تُحدّث لحظياً
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER TABLE public.notifications REPLICA IDENTITY FULL;

-- التقييمات تُحدّث لحظياً
ALTER PUBLICATION supabase_realtime ADD TABLE public.reviews;
ALTER TABLE public.reviews REPLICA IDENTITY FULL;
```

---

## RLS Policies

```sql
-- الشكاوى: المالك يدير
CREATE POLICY "members manage complaints"
  ON public.complaints FOR ALL TO authenticated
  USING (user_has_restaurant_access(restaurant_id))
  WITH CHECK (user_has_restaurant_access(restaurant_id));

-- الإشعارات: المالك يقرأ ويحذف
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

-- التقييمات: المالك يقرأ
CREATE POLICY "owner reads reviews"
  ON public.reviews FOR SELECT TO authenticated
  USING (public.user_owns_restaurant(restaurant_id));
```
