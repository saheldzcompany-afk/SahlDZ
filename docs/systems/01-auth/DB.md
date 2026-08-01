# Auth Database Schema

## الجداول

### users
المستخدمون (المالكون)

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
```

---

### restaurants
المطاعم

```sql
CREATE TABLE restaurants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    owner_id UUID REFERENCES users(id) ON DELETE CASCADE,
    logo_url TEXT,
    google_maps_link TEXT,
    phone VARCHAR(20),
    address TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_restaurants_owner ON restaurants(owner_id);
```

---

### individual_chef_credentials
بيانات الطهاة

```sql
CREATE TABLE individual_chef_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    pin_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_chefs_restaurant ON individual_chef_credentials(restaurant_id);
```

---

### individual_chef_sessions
جلسات الطهاة

```sql
CREATE TABLE individual_chef_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chef_id UUID REFERENCES individual_chef_credentials(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_chef_sessions_token ON individual_chef_sessions(token);
CREATE INDEX idx_chef_sessions_chef ON individual_chef_sessions(chef_id);
```

---

### waiter_credentials
بيانات النادلين

```sql
CREATE TABLE waiter_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    pin_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_waiters_restaurant ON waiter_credentials(restaurant_id);
```

---

### waiter_sessions
جلسات النادلين

```sql
CREATE TABLE waiter_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    waiter_id UUID REFERENCES waiter_credentials(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_waiter_sessions_token ON waiter_sessions(token);
```

---

### cashier_credentials
بيانات الكاشي

```sql
CREATE TABLE cashier_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    pin_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_cashiers_restaurant ON cashier_credentials(restaurant_id);
```

---

### cashier_sessions
جلسات الكاشي

```sql
CREATE TABLE cashier_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cashier_id UUID REFERENCES cashier_credentials(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_cashier_sessions_token ON cashier_sessions(token);
```

---

### staff_login_attempts
محاولات دخول الموظفين

```sql
CREATE TABLE staff_login_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID,
    staff_type VARCHAR(50),
    ip_address INET,
    success BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_login_attempts_staff ON staff_login_attempts(staff_id, staff_type);
CREATE INDEX idx_login_attempts_time ON staff_login_attempts(created_at);
```

---

## العلاقات

```
users ──1:N──► restaurants
restaurants ──1:N──► individual_chef_credentials
restaurants ──1:N──► waiter_credentials
restaurants ──1:N──► cashier_credentials
individual_chef_credentials ──1:N──► individual_chef_sessions
waiter_credentials ──1:N──► waiter_sessions
cashier_credentials ──1:N──► cashier_sessions
```

---

## Functions

### cleanup_expired_sessions
حذف الجلسات منتهية الصلاحية

```sql
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
    DELETE FROM individual_chef_sessions WHERE expires_at < NOW();
    DELETE FROM waiter_sessions WHERE expires_at < NOW();
    DELETE FROM cashier_sessions WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- تشغيل كل ساعة
SELECT cron.schedule('cleanup-sessions', '0 * * * *', 'SELECT cleanup_expired_sessions()');
```

### check_login_attempts
فحص محاولات الدخول

```sql
CREATE OR REPLACE FUNCTION check_login_attempts(
    p_staff_id UUID,
    p_staff_type VARCHAR,
    p_max_attempts INT DEFAULT 5,
    p_lockout_minutes INT DEFAULT 15
)
RETURNS BOOLEAN AS $$
DECLARE
    attempt_count INT;
BEGIN
    SELECT COUNT(*) INTO attempt_count
    FROM staff_login_attempts
    WHERE staff_id = p_staff_id
      AND staff_type = p_staff_type
      AND success = false
      AND created_at > NOW() - (p_lockout_minutes || ' minutes')::INTERVAL;

    RETURN attempt_count < p_max_attempts;
END;
$$ LANGUAGE plpgsql;
```
