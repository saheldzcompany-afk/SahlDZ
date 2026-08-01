# نظام القائمة - Database Schema

## نظرة عامة

Schema قاعدة البيانات للنظام responsible عن إدارة القائمة والمكونات والوصفات والموردين.

---

## الفئات

### categories
فئات القائمة

```sql
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  display_order int NOT NULL DEFAULT 0,
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX categories_restaurant_id_idx ON public.categories(restaurant_id);
```

---

### menu_items
أصناف القائمة

```sql
CREATE TABLE public.menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE NOT NULL,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  description text,
  price numeric(10,2) NOT NULL,
  image_url text,
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX menu_items_restaurant_id_idx ON public.menu_items(restaurant_id);
CREATE INDEX menu_items_category_id_idx ON public.menu_items(category_id);
```

---

## المكونات والمخزون

### ingredients
المكونات (المخزون)

```sql
CREATE TABLE public.ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  name text NOT NULL,
  unit text NOT NULL,
  current_stock numeric NOT NULL DEFAULT 0,
  alert_threshold numeric NOT NULL DEFAULT 0,
  cost_per_unit numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ingredients_restaurant ON public.ingredients(restaurant_id);

CREATE TRIGGER trg_ingredients_updated
  BEFORE UPDATE ON public.ingredients
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

---

### menu_item_recipes
وصفات الأصناف (ربط الأصناف بالمكونات)

```sql
CREATE TABLE public.menu_item_recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  menu_item_id uuid NOT NULL,
  ingredient_id uuid NOT NULL,
  quantity numeric NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(menu_item_id, ingredient_id)
);

CREATE INDEX idx_menu_item_recipes_item ON public.menu_item_recipes(menu_item_id);
CREATE INDEX idx_menu_item_recipes_rest ON public.menu_item_recipes(restaurant_id);
```

---

## الموردين والمشتريات

### suppliers
الموردين

```sql
CREATE TABLE public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  name text NOT NULL,
  phone text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_suppliers_restaurant ON public.suppliers(restaurant_id);
```

---

### purchase_orders
أوامر الشراء

```sql
CREATE TABLE public.purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  total numeric NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_po_restaurant ON public.purchase_orders(restaurant_id);
CREATE INDEX idx_po_supplier ON public.purchase_orders(supplier_id);
```

---

### purchase_items
عناصر أوامر الشراء

```sql
CREATE TABLE public.purchase_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id uuid NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  ingredient_id uuid NOT NULL REFERENCES public.ingredients(id) ON DELETE RESTRICT,
  quantity numeric NOT NULL,
  unit_price numeric NOT NULL,
  subtotal numeric NOT NULL
);

CREATE INDEX idx_pi_order ON public.purchase_items(purchase_order_id);
```

---

### supplier_transactions
سجل معاملات الموردين (دائن/مدين)

```sql
CREATE TABLE public.supplier_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  supplier_id uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('purchase','payment','advance','return')),
  amount numeric(12,2) NOT NULL DEFAULT 0,
  notes text,
  date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_supplier_tx_supplier ON public.supplier_transactions(supplier_id, date DESC);
CREATE INDEX idx_supplier_tx_restaurant ON public.supplier_transactions(restaurant_id, date DESC);
```

---

## الهدر

### waste_logs
سجلات الهدر

```sql
CREATE TYPE public.waste_reason AS ENUM ('burned','expired','dropped','prep_error','other');

CREATE TABLE public.waste_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  ingredient_id uuid NOT NULL REFERENCES public.ingredients(id) ON DELETE RESTRICT,
  quantity numeric NOT NULL,
  reason public.waste_reason NOT NULL,
  reason_other text,
  logged_by text,
  cost numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_waste_restaurant ON public.waste_logs(restaurant_id);
CREATE INDEX idx_waste_created ON public.waste_logs(created_at);
```

---

## الجرد

### inventory_counts
دورات الجرد

```sql
CREATE TABLE public.inventory_counts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  count_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'open',
  notes text,
  total_variance_value numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz
);

CREATE INDEX idx_invcounts_restaurant ON public.inventory_counts(restaurant_id, count_date);
```

---

### inventory_count_items
عناصر الجرد

```sql
CREATE TABLE public.inventory_count_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  count_id uuid NOT NULL REFERENCES public.inventory_counts(id) ON DELETE CASCADE,
  ingredient_id uuid NOT NULL,
  expected_qty numeric NOT NULL DEFAULT 0,
  counted_qty numeric NOT NULL DEFAULT 0,
  variance numeric NOT NULL DEFAULT 0,
  variance_value numeric NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_invci_count ON public.inventory_count_items(count_id);
```

---

## العلاقات

```
restaurants ──1:N──► categories
restaurants ──1:N──► menu_items
categories ──1:N──► menu_items
restaurants ──1:N──► ingredients
restaurants ──1:N──► suppliers
restaurants ──1:N──► purchase_orders
suppliers ──1:N──► purchase_orders
purchase_orders ──1:N──► purchase_items
ingredients ──1:N──► purchase_items
menu_items ──1:N──► menu_item_recipes
ingredients ──1:N──► menu_item_recipes
ingredients ──1:N──► waste_logs
ingredients ──1:N──► inventory_count_items
inventory_counts ──1:N──► inventory_count_items
restaurants ──1:N──► supplier_transactions
suppliers ──1:N──► supplier_transactions
```

---

## Triggers

### خصم المخزون عند الدفع

```sql
CREATE OR REPLACE FUNCTION public.deduct_inventory_on_paid()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'paid'
     AND (OLD.status IS DISTINCT FROM 'paid')
     AND NEW.inventory_deducted_at IS NULL THEN
    UPDATE public.ingredients i
    SET current_stock = i.current_stock - sub.total_qty,
        updated_at = now()
    FROM (
      SELECT r.ingredient_id, SUM(oi.quantity * r.quantity) AS total_qty
      FROM public.order_items oi
      JOIN public.menu_item_recipes r ON r.menu_item_id = oi.menu_item_id
      WHERE oi.order_id = NEW.id
      GROUP BY r.ingredient_id
    ) sub
    WHERE i.id = sub.ingredient_id
      AND i.restaurant_id = NEW.restaurant_id;

    NEW.inventory_deducted_at := now();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_deduct_inventory_on_paid
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.deduct_inventory_on_paid();
```

---

## RLS Policies

```sql
-- الفئات: المالك يدير، القراءة العامة
CREATE POLICY "owner manages categories"
  ON public.categories FOR ALL TO authenticated
  USING (public.user_owns_restaurant(restaurant_id))
  WITH CHECK (public.user_owns_restaurant(restaurant_id));

CREATE POLICY "public can read categories"
  ON public.categories FOR SELECT TO anon, authenticated
  USING (true);

-- أصناف القائمة: المالك يدير، القراءة العامة
CREATE POLICY "owner manages menu_items"
  ON public.menu_items FOR ALL TO authenticated
  USING (public.user_owns_restaurant(restaurant_id))
  WITH CHECK (public.user_owns_restaurant(restaurant_id));

CREATE POLICY "public can read menu_items"
  ON public.menu_items FOR SELECT TO anon, authenticated
  USING (true);

-- المكونات: أعضاء المطعم يديرون
CREATE POLICY "restaurant members manage ingredients"
  ON public.ingredients FOR ALL TO authenticated
  USING (public.user_has_restaurant_access(restaurant_id))
  WITH CHECK (public.user_has_restaurant_access(restaurant_id));

-- الموردين: أعضاء المطعم يديرون
CREATE POLICY "restaurant members manage suppliers"
  ON public.suppliers FOR ALL TO authenticated
  USING (public.user_has_restaurant_access(restaurant_id))
  WITH CHECK (public.user_has_restaurant_access(restaurant_id));

-- أوامر الشراء: أعضاء المطعم يديرون
CREATE POLICY "restaurant members manage purchase_orders"
  ON public.purchase_orders FOR ALL TO authenticated
  USING (public.user_has_restaurant_access(restaurant_id))
  WITH CHECK (public.user_has_restaurant_access(restaurant_id));

-- الوصفات: أعضاء المطعم يديرون
CREATE POLICY "restaurant members manage recipes"
  ON public.menu_item_recipes FOR ALL TO authenticated
  USING (public.user_has_restaurant_access(restaurant_id))
  WITH CHECK (public.user_has_restaurant_access(restaurant_id));
```
