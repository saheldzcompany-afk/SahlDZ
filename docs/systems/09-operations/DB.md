# نظام العمليات - Database Schema

## نظرة عامة

Schema قاعدة البيانات لإدارة المخزون والموظفين والمصروفات والهدر.

---

## الجداول

### employees
الموظفون

```sql
CREATE TYPE public.salary_type AS ENUM ('monthly','daily','hourly');

CREATE TABLE public.employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  name text NOT NULL,
  role text NOT NULL,
  salary_type public.salary_type NOT NULL DEFAULT 'monthly',
  base_salary numeric NOT NULL DEFAULT 0,
  phone text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_employees_restaurant ON public.employees(restaurant_id);
```

---

### employee_salary_payments
دفعات رواتب الموظفين

```sql
CREATE TABLE public.employee_salary_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  employee_id uuid NOT NULL,
  month text NOT NULL,
  base_salary numeric(12,2) NOT NULL DEFAULT 0,
  total_deductions numeric(12,2) NOT NULL DEFAULT 0,
  net_salary numeric(12,2) NOT NULL DEFAULT 0,
  paid_at timestamptz NOT NULL DEFAULT now(),
  notes text
);

CREATE UNIQUE INDEX idx_emp_settlement_unique
  ON public.employee_salary_payments(employee_id, month);
CREATE INDEX idx_emp_settlement_restaurant
  ON public.employee_salary_payments(restaurant_id, month);
```

---

### employee_deductions
خصومات الموظفين

```sql
CREATE TABLE public.employee_deductions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  employee_id uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('advance','meal','other')),
  amount numeric(12,2) NOT NULL DEFAULT 0,
  quantity int NOT NULL DEFAULT 1,
  label text,
  date date NOT NULL DEFAULT CURRENT_DATE,
  month text NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_emp_ded_employee_month
  ON public.employee_deductions(employee_id, month);
CREATE INDEX idx_emp_ded_restaurant_month
  ON public.employee_deductions(restaurant_id, month);
```

---

### expenses
المصروفات التشغيلية

```sql
CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL,
  category text NOT NULL,
  custom_label text,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  date date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  is_recurring boolean NOT NULL DEFAULT false,
  month text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_expenses_restaurant_month
  ON public.expenses(restaurant_id, month);
CREATE INDEX idx_expenses_restaurant_date
  ON public.expenses(restaurant_id, date DESC);
```

---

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

CREATE INDEX idx_invcounts_restaurant
  ON public.inventory_counts(restaurant_id, count_date);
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
restaurants ──1:N──► employees
employees ──1:N──► employee_salary_payments
employees ──1:N──► employee_deductions
restaurants ──1:N──► expenses
restaurants ──1:N──► waste_logs
ingredients ──1:N──► waste_logs
restaurants ──1:N──► inventory_counts
inventory_counts ──1:N──► inventory_count_items
ingredients ──1:N──► inventory_count_items
```

---

## RLS Policies

```sql
-- الموظفين: أعضاء المطعم يديرون
CREATE POLICY "restaurant members manage employees"
  ON public.employees FOR ALL TO authenticated
  USING (public.user_has_restaurant_access(restaurant_id))
  WITH CHECK (public.user_has_restaurant_access(restaurant_id));

-- دفعات الرواتب: أعضاء المطعم يديرون
CREATE POLICY "members manage employee_salary_payments"
  ON public.employee_salary_payments FOR ALL TO authenticated
  USING (public.user_has_restaurant_access(restaurant_id))
  WITH CHECK (public.user_has_restaurant_access(restaurant_id));

-- الخصومات: أعضاء المطعم يديرون
CREATE POLICY "members manage employee_deductions"
  ON public.employee_deductions FOR ALL TO authenticated
  USING (public.user_has_restaurant_access(restaurant_id))
  WITH CHECK (public.user_has_restaurant_access(restaurant_id));

-- المصروفات: أعضاء المطعم يديرون
CREATE POLICY "members manage expenses"
  ON public.expenses FOR ALL TO authenticated
  USING (public.user_has_restaurant_access(restaurant_id))
  WITH CHECK (public.user_has_restaurant_access(restaurant_id));

-- الهدر: أعضاء المطعم يديرون
CREATE POLICY "members manage waste_logs"
  ON public.waste_logs FOR ALL TO authenticated
  USING (public.user_has_restaurant_access(restaurant_id))
  WITH CHECK (public.user_has_restaurant_access(restaurant_id));

-- الجرد: أعضاء المطعم يديرون
CREATE POLICY "members manage inventory_counts"
  ON public.inventory_counts FOR ALL TO authenticated
  USING (public.user_has_restaurant_access(restaurant_id))
  WITH CHECK (public.user_has_restaurant_access(restaurant_id));

CREATE POLICY "members manage inventory_count_items"
  ON public.inventory_count_items FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.inventory_counts ic
    WHERE ic.id = count_id AND user_has_restaurant_access(ic.restaurant_id)
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.inventory_counts ic
    WHERE ic.id = count_id AND user_has_restaurant_access(ic.restaurant_id)
  ));
```
