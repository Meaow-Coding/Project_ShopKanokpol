# คู่มือตรวจสอบ Session ใน Laravel

## วิธีที่ 1: ดูใน Browser DevTools (แนะนำ)

### ขั้นตอน:
1. เปิด Browser DevTools (กด `F12` หรือ `Ctrl+Shift+I`)
2. ไปที่แท็บ **Application** (Chrome) หรือ **Storage** (Firefox)
3. ด้านซ้าย เลือก **Cookies** → `http://localhost` (หรือ domain ของคุณ)
4. หา cookie ชื่อ `laravel_session` (หรือชื่อที่ตั้งใน `SESSION_COOKIE`)

### ตรวจสอบ:
- ✅ **มี cookie `laravel_session`** = Session ถูกส่งไปแล้ว
- ✅ **Value มีค่า** = Session ทำงาน
- ✅ **HttpOnly = true** = Cookie ปลอดภัย
- ✅ **SameSite = Lax** = Cookie ถูกส่งใน same-site requests

### ดูใน Network Tab:
1. ไปที่แท็บ **Network**
2. Login แล้วดู request ไป `/admin/dashboard`
3. ดู **Request Headers** → **Cookie**:
   ```
   Cookie: laravel_session=eyJpdiI6...
   ```
4. ดู **Response Headers** → **Set-Cookie**:
   ```
   Set-Cookie: laravel_session=...; path=/; httponly; samesite=lax
   ```

---

## วิธีที่ 2: ใช้ Debug Route

### ขั้นตอน:
1. หลังจาก login แล้ว ไปที่: `http://localhost/debug/session`
2. จะเห็นข้อมูล JSON แสดง:
   - `auth_check`: true/false
   - `auth_user`: ข้อมูล user ที่ login
   - `session_id`: ID ของ session
   - `session_data`: ข้อมูลทั้งหมดใน session
   - `cookies`: cookies ทั้งหมดที่ส่งมา

### ตัวอย่างผลลัพธ์:
```json
{
    "auth_check": true,
    "auth_user": {
        "id": 1,
        "username": "admin",
        "name": "Admin"
    },
    "session_id": "abc123...",
    "session_driver": "database",
    "has_session": true
}
```

---

## วิธีที่ 3: ดูใน Database (ถ้าใช้ database session driver)

### ขั้นตอน:
1. เปิด database client (phpMyAdmin, MySQL Workbench, etc.)
2. ไปที่ตาราง `sessions` (หรือชื่อที่ตั้งใน `SESSION_TABLE`)
3. หา session ที่มี `user_id` ตรงกับ user ที่ login

### ตรวจสอบ:
```sql
SELECT * FROM sessions 
WHERE user_id = 1 
ORDER BY last_activity DESC 
LIMIT 1;
```

### ดูข้อมูล:
- `id`: Session ID (ตรงกับ cookie)
- `user_id`: ID ของ user ที่ login
- `ip_address`: IP address
- `user_agent`: Browser ที่ใช้
- `payload`: ข้อมูล session (encrypted)
- `last_activity`: เวลาล่าสุดที่ใช้งาน

---

## วิธีที่ 4: ดูใน Laravel Logs

### ขั้นตอน:
1. ดูไฟล์ `storage/logs/laravel.log`
2. หา log ที่มีข้อความ "Login successful - Session Info"
3. จะเห็นข้อมูล session ทั้งหมด

### ตัวอย่าง Log:
```
[2024-01-01 12:00:00] local.INFO: Login successful - Session Info {
    "user_id": 1,
    "username": "admin",
    "auth_check": true,
    "session_id": "abc123...",
    "session_driver": "database"
}
```

### ดู Logs ใน Docker:
```bash
docker exec project_kanokpol_apache tail -f storage/logs/laravel.log
```

---

## วิธีที่ 5: ตรวจสอบใน Console (JavaScript)

### ขั้นตอน:
1. เปิด Browser DevTools → **Console**
2. พิมพ์:
```javascript
// ดู cookies ทั้งหมด
document.cookie

// ดูเฉพาะ laravel_session
document.cookie.split(';').find(c => c.trim().startsWith('laravel_session'))
```

---

## ปัญหาที่พบบ่อย

### ❌ ไม่มี cookie `laravel_session`
**สาเหตุ:**
- Session driver ไม่ถูกต้อง
- Cookie domain ไม่ตรง
- HTTPS required แต่ใช้ HTTP

**แก้ไข:**
- ตรวจสอบ `.env`: `SESSION_DRIVER=database`
- ตรวจสอบ `config/session.php`

### ❌ Cookie มีแต่ auth_check = false
**สาเหตุ:**
- Session ไม่ได้เก็บ user_id
- Session regenerate หลัง login

**แก้ไข:**
- ตรวจสอบว่า `Auth::login()` ทำงาน
- ตรวจสอบ session regenerate

### ❌ Session หายหลัง redirect
**สาเหตุ:**
- Cookie domain/path ไม่ตรง
- SameSite policy
- CORS issues

**แก้ไข:**
- ตรวจสอบ `SESSION_DOMAIN` ใน `.env`
- ตรวจสอบ `same_site` ใน `config/session.php`

---

## คำสั่งที่มีประโยชน์

### ดู Session Config:
```bash
docker exec project_kanokpol_apache php artisan config:show session
```

### Clear Session:
```bash
docker exec project_kanokpol_apache php artisan session:clear
```

### ดู Routes:
```bash
docker exec project_kanokpol_apache php artisan route:list
```

---

## หมายเหตุ

⚠️ **ลบ debug route ออกหลังทดสอบเสร็จ** เพื่อความปลอดภัย

```php
// ลบ route นี้ใน routes/web.php
Route::get('/debug/session', ...);
```

