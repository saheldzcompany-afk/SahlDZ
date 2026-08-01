# نظام القائمة (Menu System)

## نظرة عامة

النظام المسؤول عن:
- إدارة أصناف القائمة
- إدارة الفئات
- ربط الأصناف بالوصفات (حساب التكلفة)
- عرض القائمة للزبائن عبر QR
- ثيمات القائمة المختلفة

---

## Backend (Go)

### Structure

```
internal/menu/
├── handler.go          # HTTP handlers
├── service.go          # Business logic
├── repository.go       # Database queries
├── models.go           # Data models
└── themes.go           # Menu themes
```

### API Endpoints

```go
// GET /api/menu/:restaurantId
// جلب قائمة المطعم
Response:
{
    "categories": [
        {
            "id": "uuid",
            "name": "المقبلات",
            "items": [
                {
                    "id": "uuid",
                    "name": "سلطة يونانية",
                    "description": "سلطة طازجة مع جبنة فيتا",
                    "price": 350,
                    "image_url": "https://...",
                    "is_available": true
                }
            ]
        }
    ],
    "theme": {
        "id": "warm",
        "primary_color": "#D4A574",
        "layout": "grid"
    }
}

// POST /api/menu
// إضافة صنف جديد
{
    "restaurant_id": "uuid",
    "category_id": "uuid",
    "name": "سلطة يونانية",
    "description": "سلطة طازجة",
    "price": 350,
    "image_url": "https://..."
}

// PUT /api/menu/:id
// تحديث صنف
{
    "name": "سلطة يونانية (جديد)",
    "price": 400
}

// DELETE /api/menu/:id
// حذف صنف

// POST /api/menu/categories
// إضافة فئة
{
    "restaurant_id": "uuid",
    "name": "المقبلات"
}

// PUT /api/menu/:id/availability
// تحديث توفر الصنف
{
    "is_available": false
}
```

### Go Code Example

```go
// internal/menu/handler.go
package menu

import (
    "net/http"
    "github.com/gin-gonic/gin"
)

type Handler struct {
    service *Service
}

func (h *Handler) GetMenu(c *gin.Context) {
    restaurantID := c.Param("restaurantId")

    menu, err := h.service.GetMenu(c.Request.Context(), restaurantID)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusOK, menu)
}

func (h *Handler) CreateItem(c *gin.Context) {
    var req CreateItemRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    item, err := h.service.CreateItem(c.Request.Context(), req)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusCreated, item)
}

func (h *Handler) UpdateItem(c *gin.Context) {
    id := c.Param("id")
    var req UpdateItemRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    item, err := h.service.UpdateItem(c.Request.Context(), id, req)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusOK, item)
}

func (h *Handler) DeleteItem(c *gin.Context) {
    id := c.Param("id")

    if err := h.service.DeleteItem(c.Request.Context(), id); err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusOK, gin.H{"message": "Item deleted"})
}
```

```go
// internal/menu/service.go
package menu

import (
    "context"
)

type Service struct {
    repo *Repository
}

func (s *Service) GetMenu(ctx context.Context, restaurantID string) (*Menu, error) {
    // جلب الفئات
    categories, err := s.repo.GetCategories(ctx, restaurantID)
    if err != nil {
        return nil, err
    }

    // جلب الأصناف لكل فئة
    for i, cat := range categories {
        items, err := s.repo.GetItemsByCategory(ctx, cat.ID)
        if err != nil {
            return nil, err
        }
        categories[i].Items = items
    }

    // جلب الثيم
    theme, _ := s.repo.GetTheme(ctx, restaurantID)

    return &Menu{
        Categories: categories,
        Theme:      theme,
    }, nil
}

func (s *Service) CreateItem(ctx context.Context, req CreateItemRequest) (*MenuItem, error) {
    item := &MenuItem{
        RestaurantID: req.RestaurantID,
        CategoryID:   req.CategoryID,
        Name:         req.Name,
        Description:  req.Description,
        Price:        req.Price,
        ImageURL:     req.ImageURL,
        IsAvailable:  true,
    }

    if err := s.repo.CreateItem(ctx, item); err != nil {
        return nil, err
    }

    return item, nil
}

func (s *Service) CalculateCost(ctx context.Context, itemID string) (float64, error) {
    // حساب تكلفة الصنف من الوصفة
    recipe, err := s.repo.GetRecipe(ctx, itemID)
    if err != nil {
        return 0, err
    }

    var totalCost float64
    for _, ingredient := range recipe.Ingredients {
        totalCost += ingredient.Quantity * ingredient.UnitCost
    }

    return totalCost, nil
}
```

---

## Database Schema

```sql
-- فئات القائمة
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- أصناف القائمة
CREATE TABLE menu_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    image_url TEXT,
    is_available BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ثيمات القائمة
CREATE TABLE menu_themes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    theme_id VARCHAR(50) DEFAULT 'warm',
    layout_id VARCHAR(50) DEFAULT 'grid',
    primary_color VARCHAR(7) DEFAULT '#D4A574',
    updated_at TIMESTAMP DEFAULT NOW()
);
```

---

## Frontend Components

### Menu Management (Dashboard)
```tsx
// src/routes/dashboard.menu.tsx
import { useState } from 'react'

export function MenuManagement() {
    const [categories, setCategories] = useState<Category[]>([])
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

    const handleAddItem = async (item: CreateItemRequest) => {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/menu`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
            },
            body: JSON.stringify(item),
        })

        if (response.ok) {
            // Refresh menu
            fetchMenu()
        }
    }

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold mb-6">إدارة القائمة</h1>

            {/* Categories */}
            <div className="flex gap-2 mb-6 overflow-x-auto">
                {categories.map((cat) => (
                    <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`px-4 py-2 rounded-lg whitespace-nowrap ${
                            selectedCategory === cat.id
                                ? 'bg-primary text-white'
                                : 'bg-gray-100'
                        }`}
                    >
                        {cat.name}
                    </button>
                ))}
                <button className="px-4 py-2 rounded-lg bg-gray-200">
                    + إضافة فئة
                </button>
            </div>

            {/* Items Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {getItemsByCategory(selectedCategory).map((item) => (
                    <MenuItemCard
                        key={item.id}
                        item={item}
                        onEdit={() => handleEditItem(item)}
                        onDelete={() => handleDeleteItem(item.id)}
                    />
                ))}
            </div>
        </div>
    )
}

function MenuItemCard({ item, onEdit, onDelete }: MenuItemCardProps) {
    return (
        <div className="border rounded-lg overflow-hidden">
            {item.image_url && (
                <img
                    src={item.image_url}
                    alt={item.name}
                    className="w-full h-48 object-cover"
                />
            )}
            <div className="p-4">
                <h3 className="font-bold">{item.name}</h3>
                <p className="text-gray-500 text-sm">{item.description}</p>
                <div className="flex justify-between items-center mt-4">
                    <span className="text-lg font-bold">{item.price} دج</span>
                    <div className="flex gap-2">
                        <button onClick={onEdit} className="text-blue-500">تعديل</button>
                        <button onClick={onDelete} className="text-red-500">حذف</button>
                    </div>
                </div>
            </div>
        </div>
    )
}
```

### Customer QR Menu
```tsx
// src/routes/r.$qr_token.tsx
import { useQuery } from '@tanstack/react-query'

export function CustomerMenu() {
    const { qr_token } = Route.useParams()

    const { data: menu, isLoading } = useQuery({
        queryKey: ['menu', qr_token],
        queryFn: () => fetchMenuByQR(qr_token),
    })

    if (isLoading) return <LoadingSpinner />

    return (
        <div
            className="min-h-screen"
            style={{
                backgroundColor: menu.theme?.primary_color || '#FFF8F0',
            }}
        >
            {/* Restaurant Header */}
            <header className="p-4 text-center">
                <img
                    src={menu.restaurant.logo_url}
                    alt={menu.restaurant.name}
                    className="w-20 h-20 mx-auto rounded-full"
                />
                <h1 className="text-2xl font-bold mt-2">{menu.restaurant.name}</h1>
            </header>

            {/* Categories Tabs */}
            <div className="flex overflow-x-auto gap-2 px-4">
                {menu.categories.map((cat) => (
                    <a
                        key={cat.id}
                        href={`#${cat.id}`}
                        className="px-4 py-2 bg-white rounded-full shadow whitespace-nowrap"
                    >
                        {cat.name}
                    </a>
                ))}
            </div>

            {/* Menu Items */}
            <div className="p-4">
                {menu.categories.map((cat) => (
                    <section key={cat.id} id={cat.id} className="mb-8">
                        <h2 className="text-xl font-bold mb-4">{cat.name}</h2>
                        <div className="grid grid-cols-1 gap-4">
                            {cat.items.map((item) => (
                                <CustomerMenuItem key={item.id} item={item} />
                            ))}
                        </div>
                    </section>
                ))}
            </div>

            {/* Cart */}
            <Cart items={cartItems} onCheckout={handleCheckout} />
        </div>
    )
}

function CustomerMenuItem({ item }: { item: MenuItem }) {
    const { addToCart } = useCart()

    return (
        <div className="bg-white rounded-lg shadow p-4 flex gap-4">
            {item.image_url && (
                <img
                    src={item.image_url}
                    alt={item.name}
                    className="w-24 h-24 object-cover rounded"
                />
            )}
            <div className="flex-1">
                <h3 className="font-bold">{item.name}</h3>
                <p className="text-gray-500 text-sm">{item.description}</p>
                <div className="flex justify-between items-center mt-2">
                    <span className="font-bold">{item.price} دج</span>
                    <button
                        onClick={() => addToCart(item)}
                        className="bg-primary text-white px-4 py-1 rounded"
                    >
                        أضف
                    </button>
                </div>
            </div>
        </div>
    )
}
```

---

## Menu Themes

```go
// internal/menu/themes.go
package menu

var Themes = map[string]Theme{
    "warm": {
        ID:           "warm",
        Name:         "دافئ",
        PrimaryColor: "#D4A574",
        Background:   "#FFF8F0",
    },
    "cool": {
        ID:           "cool",
        Name:         "بارد",
        PrimaryColor: "#5B9BD5",
        Background:   "#F0F8FF",
    },
    "dark": {
        ID:           "dark",
        Name:         "داكن",
        PrimaryColor: "#FFD700",
        Background:   "#1A1A1A",
    },
    "nature": {
        ID:           "nature",
        Name:         "طبيعي",
        PrimaryColor: "#4CAF50",
        Background:   "#F5F5DC",
    },
    "elegant": {
        ID:           "elegant",
        Name:         "أنيق",
        PrimaryColor: "#8B0000",
        Background:   "#FFFAF0",
    },
}

var Layouts = map[string]Layout{
    "grid": {
        ID:   "grid",
        Name: "شبكة",
    },
    "list": {
        ID:   "list",
        Name: "قائمة",
    },
    "carousel": {
        ID:   "carousel",
        Name: "سلايدر",
    },
}
```

---

## Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    تدفق القائمة                             │
└─────────────────────────────────────────────────────────────┘

المالك (إدارة القائمة):
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│ لوحة    │───►│ إدارة   │───►│ إضافة/  │───►│ حفظ في  │
│ التحكم  │    │ القائمة  │    │ تعديل   │    │ قاعدة   │
└──────────┘    └──────────┘    │ صنف     │    │ البيانات │
                                └──────────┘    └──────────┘

الزبون (QR Menu):
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│ مسح     │───►│ عرض     │───►│ اختيار  │───►│ إرسال   │
│ رمز QR  │    │ القائمة  │    │ أطباق   │    │ طلب     │
└──────────┘    └──────────┘    └──────────┘    └──────────┘
```

---

## ملاحظات التنفيذ

### 1. الصور
- يتم رفع الصور على Supabase Storage أو أي CDN
- الحد الأقصى: 5MB لكل صورة
- الصيغ المدعومة: JPG, PNG, WebP

### 2. التوفر (Availability)
- يمكن للمالك تعطيل/تفعيل أي صنف
- الأصناف المعطاة لا تظهر للزبائن

### 3. الترتيب (Sort Order)
- يمكن للمالك ترتيب الفئات والأصناف
- يتم حفظ الترتيب في قاعدة البيانات

### 4. الأسعار
- بالدينار الجزائري (DZD)
- يمكن تحديد أسعار خاصة (مثلاً: سعر الغداء)

### 5. الثيمات
- 5 ثيمات جاهزة
- يمكن تخصيص الألوان
- 3 تخطيطات (شبكة، قائمة، سلايدر)
