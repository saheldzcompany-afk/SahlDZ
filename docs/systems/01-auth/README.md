# نظام المصادقة (Auth System)

## نظرة عامة

النظام المسؤول عن:
- تسجيل حسابات جديدة (المالكون)
- تسجيل الدخول/الخروج
- إدارة الجلسات
- مصادقة PIN للطهاة والنادلين والكاشي
- حماية المسارات (Route Protection)

---

## المستخدمون

| الدور | طريقة الدخول | الصلاحيات |
|-------|--------------|-----------|
| المالك/المدير | بريد + كلمة مرور | كاملة |
| الطاهي (Chef) | PIN (4 أرقام) | شاشة المطبخ فقط |
| النادل (Waiter) | PIN (4 أرقام) | شاشة النادل فقط |
| الكاشي (Cashier) | PIN (4 أرقام) | شاشة الكاشي فقط |

---

## Backend (Go)

### Structure

```
internal/auth/
├── handler.go          # HTTP handlers
├── service.go          # Business logic
├── repository.go       # Database queries
├── middleware.go        # Auth middleware
├── models.go           # Data models
└── utils.go            # Utilities (hash, JWT)
```

### API Endpoints

```go
// POST /api/auth/register
// التسجيل
{
    "email": "user@example.com",
    "password": "password123",
    "restaurant_name": "مطعمي"
}

// POST /api/auth/login
// تسجيل الدخول
{
    "email": "user@example.com",
    "password": "password123"
}

// Response:
{
    "token": "jwt-token",
    "user": {
        "id": "uuid",
        "email": "user@example.com",
        "restaurant_id": "uuid"
    }
}

// POST /api/auth/logout
// تسجيل الخروج
Headers: { "Authorization": "Bearer <token>" }

// GET /api/auth/me
// بيانات المستخدم الحالي
Headers: { "Authorization": "Bearer <token>" }

// POST /api/staff/login
// دخول الموظف (PIN)
{
    "restaurant_id": "uuid",
    "pin": "1234",
    "role": "chef" | "waiter" | "cashier"
}

// Response:
{
    "session_token": "session-token",
    "staff": {
        "id": "uuid",
        "name": "أحمد",
        "role": "chef"
    }
}
```

### Go Code Example

```go
// internal/auth/handler.go
package auth

import (
    "net/http"
    "github.com/gin-gonic/gin"
)

type Handler struct {
    service *Service
}

func NewHandler(s *Service) *Handler {
    return &Handler{service: s}
}

func (h *Handler) Register(c *gin.Context) {
    var req RegisterRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    user, err := h.service.Register(c.Request.Context(), req)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    token, err := h.service.GenerateToken(user.ID)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusCreated, gin.H{
        "token": token,
        "user":  user,
    })
}

func (h *Handler) Login(c *gin.Context) {
    var req LoginRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    user, err := h.service.Login(c.Request.Context(), req.Email, req.Password)
    if err != nil {
        c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
        return
    }

    token, err := h.service.GenerateToken(user.ID)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusOK, gin.H{
        "token": token,
        "user":  user,
    })
}

func (h *Handler) StaffLogin(c *gin.Context) {
    var req StaffLoginRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    session, err := h.service.StaffLogin(c.Request.Context(), req)
    if err != nil {
        c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid PIN"})
        return
    }

    c.JSON(http.StatusOK, gin.H{
        "session_token": session.Token,
        "staff":         session.Staff,
    })
}
```

```go
// internal/auth/service.go
package auth

import (
    "context"
    "errors"
    "time"

    "github.com/golang-jwt/jwt/v5"
    "golang.org/x/crypto/bcrypt"
)

type Service struct {
    repo   *Repository
    jwtKey []byte
}

func NewService(repo *Repository, jwtKey string) *Service {
    return &Service{
        repo:   repo,
        jwtKey: []byte(jwtKey),
    }
}

func (s *Service) Register(ctx context.Context, req RegisterRequest) (*User, error) {
    // Check if email exists
    existing, _ := s.repo.FindUserByEmail(ctx, req.Email)
    if existing != nil {
        return nil, errors.New("email already exists")
    }

    // Hash password
    hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
    if err != nil {
        return nil, err
    }

    // Create user
    user := &User{
        Email:    req.Email,
        Password: string(hashedPassword),
    }

    if err := s.repo.CreateUser(ctx, user); err != nil {
        return nil, err
    }

    // Create restaurant
    restaurant := &Restaurant{
        Name:      req.RestaurantName,
        OwnerID:   user.ID,
    }

    if err := s.repo.CreateRestaurant(ctx, restaurant); err != nil {
        return nil, err
    }

    user.RestaurantID = restaurant.ID
    return user, nil
}

func (s *Service) Login(ctx context.Context, email, password string) (*User, error) {
    user, err := s.repo.FindUserByEmail(ctx, email)
    if err != nil {
        return nil, errors.New("invalid credentials")
    }

    if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(password)); err != nil {
        return nil, errors.New("invalid credentials")
    }

    return user, nil
}

func (s *Service) GenerateToken(userID string) (string, error) {
    claims := jwt.MapClaims{
        "user_id": userID,
        "exp":     time.Now().Add(24 * time.Hour).Unix(),
    }

    token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
    return token.SignedString(s.jwtKey)
}

func (s *Service) StaffLogin(ctx context.Context, req StaffLoginRequest) (*Session, error) {
    // Find staff by PIN and role
    staff, err := s.repo.FindStaffByPIN(ctx, req.RestaurantID, req.PIN, req.Role)
    if err != nil {
        return nil, errors.New("invalid PIN")
    }

    // Create session
    session := &Session{
        StaffID:   staff.ID,
        Token:     generateSessionToken(),
        ExpiresAt: time.Now().Add(8 * time.Hour),
    }

    if err := s.repo.CreateSession(ctx, session); err != nil {
        return nil, err
    }

    return session, nil
}
```

```go
// internal/auth/middleware.go
package auth

import (
    "net/http"
    "strings"

    "github.com/gin-gonic/gin"
)

func AuthMiddleware(jwtKey string) gin.HandlerFunc {
    return func(c *gin.Context) {
        authHeader := c.GetHeader("Authorization")
        if authHeader == "" {
            c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization header required"})
            c.Abort()
            return
        }

        tokenString := strings.TrimPrefix(authHeader, "Bearer ")
        if tokenString == authHeader {
            c.JSON(http.StatusUnauthorized, gin.H{"error": "Bearer token required"})
            c.Abort()
            return
        }

        claims, err := validateToken(tokenString, jwtKey)
        if err != nil {
            c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token"})
            c.Abort()
            return
        }

        c.Set("user_id", claims["user_id"])
        c.Next()
    }
}

func StaffAuthMiddleware() gin.HandlerFunc {
    return func(c *gin.Context) {
        sessionToken := c.GetHeader("X-Session-Token")
        if sessionToken == "" {
            c.JSON(http.StatusUnauthorized, gin.H{"error": "Session token required"})
            c.Abort()
            return
        }

        session, err := validateSession(c.Request.Context(), sessionToken)
        if err != nil {
            c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid session"})
            c.Abort()
            return
        }

        c.Set("staff_id", session.StaffID)
        c.Set("staff_role", session.Role)
        c.Set("restaurant_id", session.RestaurantID)
        c.Next()
    }
}
```

---

## Database Schema

```sql
-- المستخدمون (المالكون)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- المطاعم
CREATE TABLE restaurants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    owner_id UUID REFERENCES users(id),
    logo_url TEXT,
    google_maps_link TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- بيانات الطهاة
CREATE TABLE individual_chef_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES restaurants(id),
    name VARCHAR(255) NOT NULL,
    pin_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- جلسات الطهاة
CREATE TABLE individual_chef_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chef_id UUID REFERENCES individual_chef_credentials(id),
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- بيانات النادلين (نفس الهيكل)
CREATE TABLE waiter_credentials ( LIKE individual_chef_credentials INCLUDING ALL );
CREATE TABLE waiter_sessions ( LIKE individual_chef_sessions INCLUDING ALL );

-- بيانات الكاشي (نفس الهيكل)
CREATE TABLE cashier_credentials ( LIKE individual_chef_credentials INCLUDING ALL );
CREATE TABLE cashier_sessions ( LIKE individual_chef_sessions INCLUDING ALL );

-- محاولات الدخول
CREATE TABLE staff_login_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID,
    staff_type VARCHAR(50),
    ip_address INET,
    success BOOLEAN,
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

## Frontend Components

### Login Page
```tsx
// src/routes/login.tsx
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'

export const Route = createFileRoute('/login')({
    component: LoginPage,
})

function LoginPage() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            })

            const data = await response.json()

            if (response.ok) {
                localStorage.setItem('token', data.token)
                navigate({ to: '/dashboard' })
            } else {
                alert(data.error)
            }
        } catch (error) {
            alert('خطأ في الاتصال')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex min-h-screen items-center justify-center">
            <form onSubmit={handleLogin} className="w-96 space-y-4">
                <h1 className="text-2xl font-bold text-center">تسجيل الدخول</h1>

                <input
                    type="email"
                    placeholder="البريد الإلكتروني"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full p-2 border rounded"
                    required
                />

                <input
                    type="password"
                    placeholder="كلمة المرور"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full p-2 border rounded"
                    required
                />

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-primary text-white p-2 rounded"
                >
                    {loading ? 'جاري الدخول...' : 'دخول'}
                </button>
            </form>
        </div>
    )
}
```

### Staff PIN Login
```tsx
// src/components/PinLogin.tsx
import { useState } from 'react'

interface PinLoginProps {
    role: 'chef' | 'waiter' | 'cashier'
    restaurantId: string
    onSuccess: (session: any) => void
}

export function PinLogin({ role, restaurantId, onSuccess }: PinLoginProps) {
    const [pin, setPin] = useState('')
    const [loading, setLoading] = useState(false)

    const handlePinInput = (digit: string) => {
        if (pin.length < 4) {
            const newPin = pin + digit
            setPin(newPin)

            if (newPin.length === 4) {
                submitPin(newPin)
            }
        }
    }

    const submitPin = async (pinCode: string) => {
        setLoading(true)
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/staff/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    restaurant_id: restaurantId,
                    pin: pinCode,
                    role,
                }),
            })

            const data = await response.json()

            if (response.ok) {
                localStorage.setItem('session_token', data.session_token)
                onSuccess(data)
            } else {
                alert('PIN غير صحيح')
                setPin('')
            }
        } catch (error) {
            alert('خطأ في الاتصال')
            setPin('')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex flex-col items-center gap-4">
            <div className="flex gap-2">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                    <button
                        key={digit}
                        onClick={() => handlePinInput(digit.toString())}
                        className="w-16 h-16 text-2xl font-bold border rounded-lg hover:bg-gray-100"
                    >
                        {digit}
                    </button>
                ))}
            </div>
            <div className="flex gap-2">
                <button
                    onClick={() => setPin(pin.slice(0, -1))}
                    className="w-16 h-16 text-2xl font-bold border rounded-lg"
                >
                    ←
                </button>
                <button
                    onClick={() => handlePinInput('0')}
                    className="w-16 h-16 text-2xl font-bold border rounded-lg hover:bg-gray-100"
                >
                    0
                </button>
            </div>
            <div className="flex gap-2">
                {pin.split('').map((_, i) => (
                    <div key={i} className="w-4 h-4 rounded-full bg-primary" />
                ))}
            </div>
            {loading && <p>جاري التحقق...</p>}
        </div>
    )
}
```

---

## Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    تدفق المصادقة                            │
└─────────────────────────────────────────────────────────────┘

المالك:
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│ الصفحة   │───►│ إدخال    │───►│ التحقق  │───►│ لوحة    │
│ الرئيسية │    │ البريد   │    │ JWT      │    │ التحكم  │
└──────────┘    │ وال كلمة │    │ Token    │    └──────────┘
                │ المرور   │    └──────────┘
                └──────────┘

الموظف (PIN):
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│ شاشة    │───►│ إدخال    │───►│ التحقق  │───►│ الشاشة  │
│ الدخول   │    │ PIN      │    │ Session  │    │ الخاصة  │
└──────────┘    │ (4 أرقام)│    │ Token    │    └──────────┘
                └──────────┘    └──────────┘
```

---

## ملاحظات التنفيذ

### 1. كلمة المرور
- يتم تشفيرها باستخدام bcrypt
- لا يتم تخزينها كنص واضح

### 2. JWT Token
- صلاحية 24 ساعة للمالكين
- يُحدث تلقائياً عند التجديد

### 3. Session Token للموظفين
- صلاحية 8 ساعات
- يُحذف عند تسجيل الخروج

### 4. Rate Limiting
- 5 محاولات فاشلة = قفل لمدة 15 دقيقة
- يتم تسجيل كل المحاولات

### 5. PIN Code
- 4 أرقام فقط
- مشفوع بـ hash في قاعدة البيانات
- فرصة واحدة كل 30 ثانية
