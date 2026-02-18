# Laravel Optimization Guide

## 📋 ภาพรวม

Laravel Optimization เป็นการ optimize การโหลดหน้าเว็บให้เร็วขึ้นโดยการ cache:
- **Config files** → `bootstrap/cache/config.php`
- **Routes** → `bootstrap/cache/routes-v7.php`
- **Views** → Compiled Blade templates
- **Composer autoload** → Optimized classmap

**ผลลัพธ์:** ลดเวลาโหลดหน้าเว็บจาก **5-10 วินาที** เหลือ **1-2 วินาที** (ลดได้ 70-80%)

---

## 🚀 วิธีใช้งาน

### Windows:
```bash
docker-optimize.bat
```

### Linux/Mac:
```bash
chmod +x docker-optimize.sh
./docker-optimize.sh
```

### Manual (ถ้าต้องการรันแยก):
```bash
# Optimize Laravel
docker-compose exec web php artisan optimize

# Optimize Composer autoload
docker-compose exec web php composer.phar dump-autoload --optimize --classmap-authoritative
```

---

## ⚠️ เมื่อไหร่ที่ควรรัน Optimize

รัน `docker-optimize.bat` หรือ `./docker-optimize.sh` **ทุกครั้งที่:**

### 1. แก้ไข Config Files
```bash
# หลังจากแก้ไขไฟล์ใน config/
config/app.php
config/database.php
config/cache.php
config/session.php
# หรือไฟล์ config อื่นๆ

# จากนั้นรัน:
docker-optimize.bat          # Windows
./docker-optimize.sh         # Linux/Mac
```

### 2. แก้ไข Routes
```bash
# หลังจากแก้ไขไฟล์ใน routes/
routes/web.php
routes/api.php
# หรือไฟล์ routes อื่นๆ

# จากนั้นรัน:
docker-optimize.bat          # Windows
./docker-optimize.sh         # Linux/Mac
```

### 3. แก้ไข Views (Blade Templates)
```bash
# หลังจากแก้ไขไฟล์ใน resources/views/
resources/views/layouts/app.blade.php
resources/views/pages/dashboard.blade.php
# หรือไฟล์ views อื่นๆ

# จากนั้นรัน:
docker-optimize.bat          # Windows
./docker-optimize.sh         # Linux/Mac
```

### 4. Install/Update Composer Packages
```bash
# หลังจากรัน:
docker-compose exec web composer install
docker-compose exec web composer update

# จากนั้นรัน:
docker-optimize.bat          # Windows
./docker-optimize.sh         # Linux/Mac
```

### 5. ก่อน Deploy Production
```bash
# ก่อน deploy ไป production server
docker-optimize.bat          # Windows
./docker-optimize.sh         # Linux/Mac
```

---

## 🔧 Clear Cache (เมื่อต้องการ)

ถ้าต้องการลบ cache ทั้งหมด:

```bash
# วิธีที่ 1: ใช้ script (แนะนำ)
docker-clear-cache.bat          # Windows
./docker-clear-cache.sh         # Linux/Mac

# วิธีที่ 2: ใช้ artisan command
docker-compose exec web php artisan optimize:clear
```

**แล้วรัน optimize ใหม่:**
```bash
docker-optimize.bat          # Windows
./docker-optimize.sh         # Linux/Mac
```

---

## 📝 Workflow แนะนำ

### Development Workflow:
```
1. แก้ไขโค้ด (config/routes/views)
   ↓
2. ทดสอบการเปลี่ยนแปลง
   ↓
3. รัน optimize
   docker-optimize.bat  หรือ  ./docker-optimize.sh
   ↓
4. ทดสอบอีกครั้ง (ควรเร็วขึ้น)
```

### Production Deploy Workflow:
```
1. Pull latest code
   ↓
2. Install/Update dependencies
   composer install --optimize-autoloader --no-dev
   ↓
3. Run migrations
   php artisan migrate --force
   ↓
4. Clear old cache
   php artisan optimize:clear
   ↓
5. Optimize Laravel
   php artisan optimize
   composer dump-autoload --optimize --classmap-authoritative
   ↓
6. Build assets (frontend)
   npm run build
   ↓
7. Restart services
```

---

## 🔍 ตรวจสอบว่า Optimize ทำงานหรือไม่

### ตรวจสอบ Cache Files:
```bash
# ดูไฟล์ cache ที่สร้างขึ้น
docker-compose exec web ls -la bootstrap/cache/

# ควรเห็น:
# - config.php (config cache)
# - routes-v7.php (route cache)
# - packages.php (composer packages)
# - services.php (service providers)
```

### ตรวจสอบ OPcache:
```bash
# ดู OPcache status
docker-compose exec web php -i | findstr opcache
# หรือ
docker-compose exec web php -i | grep opcache

# ควรเห็น:
# opcache.enable => On => On
```

---

## ⚡ Performance Improvement

### ก่อน Optimize:
- **เวลาโหลดหน้าเว็บครั้งแรก:** 5-10 วินาที
- **สาเหตุ:**
  - Laravel ต้อง load config files หลายไฟล์ทุกครั้ง
  - Laravel ต้อง compile routes ทุกครั้ง
  - Laravel ต้อง compile views ทุกครั้ง
  - Composer autoload ต้อง scan files ใหม่ทุกครั้ง

### หลัง Optimize:
- **เวลาโหลดหน้าเว็บครั้งแรก:** 1-2 วินาที
- **สาเหตุ:**
  - Config ถูก cache เป็นไฟล์เดียว (`config.php`)
  - Routes ถูก cache เป็นไฟล์เดียว (`routes-v7.php`)
  - Views ถูก compile และ cache ไว้แล้ว
  - Composer autoload ถูก optimize เป็น classmap

**ลดเวลาได้ 70-80%!** 🚀

---

## 🐛 Troubleshooting

### ปัญหา: หน้าเว็บแสดงข้อมูลเก่า
**แก้ไข:**
```bash
# Clear cache และ optimize ใหม่
docker-clear-cache.bat          # Windows
./docker-clear-cache.sh         # Linux/Mac
docker-optimize.bat             # Windows
./docker-optimize.sh            # Linux/Mac
```

### ปัญหา: Error เกี่ยวกับ config cache
**แก้ไข:**
```bash
# Clear config cache
docker-compose exec web php artisan config:clear

# Cache config ใหม่
docker-compose exec web php artisan config:cache
```

### ปัญหา: Route ไม่ทำงาน
**แก้ไข:**
```bash
# Clear route cache
docker-compose exec web php artisan route:clear

# Cache routes ใหม่
docker-compose exec web php artisan route:cache
```

---

## 📚 เอกสารเพิ่มเติม

- [Laravel Optimization Documentation](https://laravel.com/docs/optimization)
- [OPcache Documentation](https://www.php.net/manual/en/book.opcache.php)
- [Composer Autoloader Optimization](https://getcomposer.org/doc/articles/autoloader-optimization.md)
