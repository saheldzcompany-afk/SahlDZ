# خطة تحسين فقاعات الشرح — المعمارية

## ❌ مشكلة المخطط السابق
- react-joyride يظهر tooltip وحيد لكل خطوة — احنا نحتاج 3 فقاعات في نفس الوقت
- joyride يتحكم بالصفحة كاملة (overlay) ويتعارض مع الـ bottom bar
- ما يحل مشكلة التموضع الدقيق لعناصر متعددة

## ✅ الحل: @floating-ui/react
مكتبة positioning من نفس فريق Radix — خفيفة، تسمح بعناصر عائمة متعددة، تتعامل مع scroll/resize، وموجودة أصلاً في dependencies.

---

## 1. الهيكلة (Architecture)

```
DashboardLayout
├── Sidebar
├── Main Content Area
│   ├── TourAnnotationLayer (fixed, pointer-events-none)
│   │   ├── TourAnnotation #1  ← floating-ui relative to [data-annotate="x"]
│   │   │   ├── Arrow
│   │   │   └── Card (label + text)
│   │   ├── TourAnnotation #2  ← floating-ui relative to [data-annotate="y"]
│   │   └── TourAnnotation #3  ← floating-ui relative to [data-annotate="z"]
│   └── Real Component (orders, menu, etc.)
│       ├── <div data-annotate="orders-columns">...</div>
│       ├── <div data-annotate="orders-card">...</div>
│       └── ...
├── Coachmark Arrow (existing — points to sidebar)
├── Bottom Bar (existing — progress, فهمت, تخطي)
└── Chatbot
```

## 2. تدفق البيانات (Data Flow)

```
tourSteps[step].annotations[]
  ├── target: string    → CSS selector للعنصر (مثال: "[data-annotate='orders-columns']")
  ├── label, text       → محتوى الفقاعة
  └── placement?        → "top" | "bottom" | "left" | "right" (اختياري، Floating UI يحدد تلقائياً)

DashboardTour
  ├── يحلق على annotation.target
  ├── يستخدم useFloating() لكل annotation
  ├── يرسم <TourAnnotation> بجانب كل عنصر
  └── showTip ? 3 : 1 → عدد الفقاعات
```

## 3. تنفيذ TourAnnotation

```
<TourAnnotation
  target="[data-annotate='orders-columns']"  ← CSS selector
  label="أعمدة الطلبات"
  text="كل عمود يمثل مرحلة..."
  show={true}
/>
```

المكون:
```
useFloating() ← يستقبل ref للعنصر المستهدف
├── strategy: "fixed" (ثابت أثناء scroll)
├── middleware: [shift(), flip(), arrow({ element: arrowRef })]
├── placement: "right-start" (إلى اليمين في RTL)
└── whileElementsMounted: autoUpdate (يتابع scroll/resize)

render:
  <div ref={refs.setFloating} style={floatingStyles}>
    <div ref={arrowRef} className="arrow" /> ← سهم
    <div className="card">
      <div className="label">{label}</div>
      <p className="text">{text}</p>
    </div>
  </div>
```

## 4. التعديلات على الملفات

### A. DashboardTour.tsx
- import { useFloating, autoUpdate, shift, flip, arrow } from "@floating-ui/react"
- إنشاء مكون `TourAnnotation` يستقبل (target selector, label, text, show)
- إزالة الـ overlay اليدوي (fixed z-[58])
- إضافة `<TourAnnotation>` لكل annotation في current.annotations
- coachmark + bottom bar يبقى كما هو

### B. كل صفحة dashboard (6 صفحات + OpsTourContent)
إضافة `data-annotate` على العناصر الرئيسية:

| الصفحة | العنصر | data-annotate |
|--------|--------|---------------|
| dashboard.orders.tsx | حاوية الأعمدة | "orders-columns" |
| dashboard.orders.tsx | أول بطاقة طلب | "orders-card" |
| dashboard.orders.tsx | أزرار الإجراءات | "orders-actions" |
| dashboard.menu.tsx | شبكة الأصناف | "menu-grid" |
| dashboard.menu.tsx | أزرار التحكم | "menu-controls" |
| dashboard.menu.tsx | زر الإضافة | "menu-add" |
| dashboard.tables.tsx | بطاقات الطاولات | "tables-grid" |
| dashboard.tables.tsx | QR | "tables-qr" |
| dashboard.tables.tsx | زر الإضافة | "tables-add" |
| dashboard.analytics.tsx | بطاقات المؤشرات | "analytics-cards" |
| dashboard.analytics.tsx | الرسم البياني | "analytics-chart" |
| dashboard.analytics.tsx | زر التصدير | "analytics-export" |
| OpsTourContent (dashboard.tsx) | التبويبات | "ops-tabs" |
| OpsTourContent (dashboard.tsx) | جدول المخزون | "ops-table" |
| OpsTourContent (dashboard.tsx) | بطاقة الوصفة | "ops-recipe" |
| dashboard.reviews.tsx | تقييم عام | "reviews-rating" |
| dashboard.reviews.tsx | بطاقة تقييم | "reviews-card" |
| dashboard.reviews.tsx | إحصائيات | "reviews-stats" |
| dashboard.settings.tsx | بيانات المطعم | "settings-info" |
| dashboard.settings.tsx | الموظفون | "settings-staff" |
| dashboard.settings.tsx | الإشعارات | "settings-notify" |

## 5. شكل الفقاعة (Visual)

```
RTL layout (sidebar يمين، محتوى يسار):

[sidebar] │  ┌──────────────────────────────────┐
          │  │  [أعمدة الطلبات] ← فقاعة         │
          │  │  ┌──────┐ ┌──────┐ ┌──────┐     │
          │  │  │ جديد │ │تحضير│ │ جاهز│ ←──┐ │
          │  │  └──────┘ └──────┘ └──────┘    │ │
          │  │                          ┌─────┴┴──┐
          │  │                          │ أعمدة    │
          │  │                          │ الطلبات  │
          │  │                          └──────────┘
          │  │  ┌──────────────────────┐
          │  │  │ طلب #102 • زبون: ... │ ← فقاعة
          │  │  │ 1,200 د.ج • 10 د     │
          │  │  │ [قبول] [تجهيز]       │
          │  │  └──────────────────────┘
          │  │
```

- كل فقاعة متصلة بالعنصر عن طريق سهم صغير
- Floating UI يتولى اختيار أفضل position (يمين/يسار/فوق/تحت) حسب المساحة
- إذا ضاقت المساحة: flip() يقلب الفقاعة للجهة المقابلة
- shift() يضمن الفقاعة ما تتجاوز حدود الشاشة

## 6. CSS للفقاعة

```css
/* في styles.css أو Tailwind */
.annotation-card {
  background: var(--card);
  border: 1px solid var(--primary);
  border-radius: 8px;
  padding: 8px 12px;
  max-width: 220px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  z-index: 61;
}
.annotation-arrow {
  fill: var(--card);
  stroke: var(--primary);
  stroke-width: 1;
}
```

---

## جدول التنفيذ

1. `npm install @floating-ui/react`
2. إنشاء `src/components/TourAnnotation.tsx` — مكون Floating UI
3. تحديث `DashboardTour.tsx` — استعمال TourAnnotation بدل الـ absolute manual
4. إضافة `data-annotate` في `dashboard.orders.tsx` و `dashboard.menu.tsx` و `dashboard.tables.tsx`
5. إضافة `data-annotate` في `dashboard.analytics.tsx` و `dashboard.reviews.tsx` و `dashboard.settings.tsx`
6. إضافة `data-annotate` في `OpsTourContent` داخل `dashboard.tsx`
7. حذف الـ overlay اليدوي من DashboardTour.tsx
8. TypeScript check
