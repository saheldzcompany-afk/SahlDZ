# نظام الطلبات - Database Schema

## نظرة عامة

Schema قاعدة البيانات للطلبات والعناصر والتقييمات.

---

## الجداول

### orders
الطلبات الرئيسية

```sql
CREATE TYPE public.order_status AS ENUM ('new', 'preparing', 'ready', 'paid');

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE NOT NULL,
  table_id uuid REFERENCES public.tables(id) ON DELETE SET NULL,
  status public.order_status NOT NULL DEFAULT 'new',
  total numeric(10,2) NOT NULL,
  acknowledged boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  served_at timestamptz,
  review_due_at timestamptz,
  notes text,
  order_type text NOT NULL DEFAULT 'dine_in',
  customer_name text,
  customer_phone text,
  customer_address text,
  assigned_driver_chat_id bigint,
  assigned_waiter_id uuid,
  assigned_kitchen_id uuid,
  inventory_deducted_at timestamptz
);

CREATE INDEX orders_restaurant_id_idx ON public.orders(restaurant_id);
CREATE INDEX orders_status_idx ON public.orders(status);
CREATE INDEX orders_created_at_idx ON public.orders(created_at);
CREATE INDEX idx_orders_order_type ON public.orders(order_type);
```

---

### order_items
عناصر الطلب

```sql
CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  menu_item_id uuid REFERENCES public.menu_items(id) ON DELETE SET NULL,
  name_snapshot text NOT NULL,
  price_snapshot numeric(10,2) NOT NULL,
  quantity int NOT NULL CHECK (quantity > 0)
);

CREATE INDEX order_items_order_id_idx ON public.order_items(order_id);
CREATE INDEX order_items_menu_item_id_idx ON public.order_items(menu_item_id);
```

---

### reviews
التقييمات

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
CREATE INDEX reviews_order_id_idx ON public.reviews(order_id);
```

---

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

## العلاقات

```
restaurants ──1:N──► orders
tables ──1:N──► orders
orders ──1:N──► order_items
menu_items ──1:N──► order_items
orders ──1:N──► reviews
restaurants ──1:N──► reviews
restaurants ──1:N──► tables
```

---

## Realtime

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.reviews;
ALTER PUBLICATION supabase_realtime ADD TABLE public.tables;

ALTER TABLE public.orders REPLICA IDENTITY FULL;
ALTER TABLE public.reviews REPLICA IDENTITY FULL;
ALTER TABLE public.tables REPLICA IDENTITY FULL;
```

---

## RLS Policies

```sql
-- الطلبات: المالك يقرأ ويحدث، الجميع يمكنهم الإدراج (للزبائن)
CREATE POLICY "owner reads orders"
  ON public.orders FOR SELECT TO authenticated
  USING (public.user_owns_restaurant(restaurant_id));

CREATE POLICY "owner updates orders"
  ON public.orders FOR UPDATE TO authenticated
  USING (public.user_owns_restaurant(restaurant_id))
  WITH CHECK (public.user_owns_restaurant(restaurant_id));

CREATE POLICY "owner deletes orders"
  ON public.orders FOR DELETE TO authenticated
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

-- عناصر الطلب: المالك يقرأ، الجميع يمكنهم الإدراج
CREATE POLICY "owner reads order_items"
  ON public.order_items FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_id AND public.user_owns_restaurant(o.restaurant_id)
  ));

CREATE POLICY "members read order_items"
  ON public.order_items FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND public.user_has_restaurant_access(o.restaurant_id)
    )
  );

-- التقييمات: المالك يقرأ، الجميع يمكنهم الإدراج
CREATE POLICY "owner reads reviews"
  ON public.reviews FOR SELECT TO authenticated
  USING (public.user_owns_restaurant(restaurant_id));

CREATE POLICY "anyone can insert reviews"
  ON public.reviews FOR INSERT TO anon, authenticated
  WITH CHECK (true);
```
