# คำสั่ง Docker สำหรับ Laravel Project

## 🐳 Docker Container Management

### เริ่มต้น/หยุด Services
```bash
# เริ่มต้น services ทั้งหมด
docker-compose up -d

# หยุด services ทั้งหมด
docker-compose down

# เริ่มต้น services พร้อมดู logs
docker-compose up

# Restart service เฉพาะ
docker-compose restart web
docker-compose restart db
```

### ดูสถานะ
```bash
# ดู containers ที่รันอยู่
docker ps

# ดู containers ทั้งหมด (รวมที่หยุดแล้ว)
docker ps -a

# ดู logs
docker-compose logs
docker-compose logs -f web    # ติดตาม logs แบบ real-time
docker-compose logs --tail=50 # ดู 50 บรรทัดล่าสุด
```

---

## 🔧 Laravel Artisan Commands (ผ่าน Docker)

### วิธีใช้งาน Scripts (แนะนำ)

#### Windows:
```bash
# สร้าง admin user
docker-create-admin.bat

# รัน Artisan command อื่นๆ
docker-artisan.bat migrate
docker-artisan.bat db:seed
docker-artisan.bat route:list
```

#### Linux/Mac:
```bash
# ให้สิทธิ์ execute (ครั้งแรกเท่านั้น)
chmod +x docker-create-admin.sh
chmod +x docker-artisan.sh

# สร้าง admin user
./docker-create-admin.sh

# รัน Artisan command อื่นๆ
./docker-artisan.sh migrate
./docker-artisan.sh db:seed
./docker-artisan.sh route:list
```

### สร้าง Admin User
```bash
# วิธีที่ 1: ใช้ script (แนะนำ)
docker-create-admin.bat          # Windows
./docker-create-admin.sh         # Linux/Mac

# วิธีที่ 2: ใช้ docker exec โดยตรง
docker exec project_kanokpol_apache php artisan user:create-admin
```

### Build Assets (Frontend)
```bash
# Build production assets (แนะนำสำหรับ production)
docker-build-assets.bat          # Windows
./docker-build-assets.sh         # Linux/Mac

# หรือใช้ docker exec โดยตรง
docker exec project_kanokpol_apache npm run build

# Start Vite dev server (สำหรับ development)
docker-dev-server.bat            # Windows
./docker-dev-server.sh           # Linux/Mac

# หรือใช้ docker exec โดยตรง
docker exec -it project_kanokpol_apache npm run dev
```

### Cache Management
```bash
# Clear cache ทั้งหมด
docker exec project_kanokpol_apache php artisan optimize:clear

# หรือใช้ script
docker-clear-cache.bat          # Windows
./docker-clear-cache.sh         # Linux/Mac

# Clear cache แยกตามประเภท
docker exec project_kanokpol_apache php artisan config:clear
docker exec project_kanokpol_apache php artisan cache:clear
docker exec project_kanokpol_apache php artisan route:clear
docker exec project_kanokpol_apache php artisan view:clear

# Cache config (สำหรับ production)
docker exec project_kanokpol_apache php artisan config:cache
docker exec project_kanokpol_apache php artisan route:cache
```

### ⚡ Laravel Optimization (สำคัญสำหรับความเร็ว!)
```bash
# Optimize Laravel - รันหลังจากแก้ไข config, routes, views
docker-optimize.bat          # Windows
./docker-optimize.sh         # Linux/Mac

# หรือใช้ docker exec โดยตรง
docker-compose exec web php artisan optimize
docker-compose exec web php composer.phar dump-autoload --optimize --classmap-authoritative
```

**⚠️ เมื่อไหร่ที่ควรรัน optimize:**
- ✅ หลังจากแก้ไข **config files** (`config/*.php`)
- ✅ หลังจากแก้ไข **routes** (`routes/*.php`)
- ✅ หลังจากแก้ไข **views** (`resources/views/*.blade.php`)
- ✅ หลังจาก **install/update Composer packages** (`composer install`, `composer update`)
- ✅ ก่อน **deploy ไป production**

**📝 Note:** การ optimize จะลดเวลาโหลดหน้าเว็บจาก 5-10 วินาทีเหลือ 1-2 วินาที!

### Database Commands
```bash
# Migration
docker exec project_kanokpol_apache php artisan migrate
docker exec project_kanokpol_apache php artisan migrate:fresh
docker exec project_kanokpol_apache php artisan migrate:rollback
docker exec project_kanokpol_apache php artisan migrate:status

# Migration + Seed
docker exec project_kanokpol_apache php artisan migrate:fresh --seed

# Seed เท่านั้น
docker exec project_kanokpol_apache php artisan db:seed
docker exec project_kanokpol_apache php artisan db:seed --class=UserSeeder
```

### อื่นๆ
```bash
# ดู routes
docker exec project_kanokpol_apache php artisan route:list

# ดู config
docker exec project_kanokpol_apache php artisan config:show database

# Tinker (Interactive Shell)
docker exec -it project_kanokpol_apache php artisan tinker
```

---

## 🗄️ Database Commands

### เข้าถึง Database ผ่าน Container
```bash
# เข้า MySQL/MariaDB
docker exec -it shop_mariadb mysql -uroot -p1234 project_kanokpol_db

# รัน SQL command
docker exec shop_mariadb mysql -uroot -p1234 project_kanokpol_db -e "SHOW TABLES;"

# Backup Database
docker exec shop_mariadb mysqldump -uroot -p1234 project_kanokpol_db > backup.sql

# Restore Database
docker exec -i shop_mariadb mysql -uroot -p1234 project_kanokpol_db < backup.sql
```

---

## 📁 File Management

### เข้าไปใน Container
```bash
# เข้าไปใน web container
docker exec -it project_kanokpol_apache bash

# เข้าไปใน database container
docker exec -it shop_mariadb bash

# ดูไฟล์ใน container
docker exec project_kanokpol_apache ls -la /var/www/html
docker exec project_kanokpol_apache cat /var/www/html/.env
```

### Copy ไฟล์
```bash
# Copy ไฟล์จาก container ไป Windows
docker cp project_kanokpol_apache:/var/www/html/.env .env.backup

# Copy ไฟล์จาก Windows ไป container
docker cp .env project_kanokpol_apache:/var/www/html/.env
```

---

## 🔨 Build & Rebuild

### Rebuild Container
```bash
# Rebuild container (เมื่อแก้ไข Dockerfile)
docker-compose build web
docker-compose up -d --build web

# Rebuild ทั้งหมด
docker-compose build
docker-compose up -d --build
```

### Clean Up
```bash
# ลบ containers ที่หยุดแล้ว
docker container prune

# ลบ images ที่ไม่ใช้
docker image prune

# ลบ volumes (ระวัง! จะลบข้อมูลใน database)
docker volume prune
```

---

## 🐛 Debugging

### ตรวจสอบ Network
```bash
# ดู network
docker network ls
docker network inspect project_shopkanokpol_default

# ทดสอบการเชื่อมต่อ
docker exec project_kanokpol_apache php -r "echo gethostbyname('db');"
```

### ตรวจสอบ Logs
```bash
# Apache Error Log
docker exec project_kanokpol_apache tail -f /var/log/apache2/error.log

# Laravel Log
docker exec project_kanokpol_apache tail -f /var/www/html/storage/logs/laravel.log

# Container Logs
docker logs project_kanokpol_apache
docker logs shop_mariadb
```

### ตรวจสอบ Permissions
```bash
# ดู permissions
docker exec project_kanokpol_apache ls -la /var/www/html/storage
docker exec project_kanokpol_apache ls -la /var/www/html/bootstrap/cache

# แก้ไข permissions (ถ้าจำเป็น)
docker exec project_kanokpol_apache chmod -R 775 /var/www/html/storage
docker exec project_kanokpol_apache chmod -R 775 /var/www/html/bootstrap/cache
```

---

## ⚡ Quick Commands (ใช้บ่อย)

```bash
# Restart ทั้งหมด
docker-compose restart

# Clear cache + Restart
docker exec project_kanokpol_apache php artisan optimize:clear && docker-compose restart web

# Optimize Laravel (หลัง dev)
docker-optimize.bat          # Windows
./docker-optimize.sh         # Linux/Mac

# ดู logs แบบ real-time
docker-compose logs -f

# เข้า Tinker
docker exec -it project_kanokpol_apache php artisan tinker

# Backup Database
docker exec shop_mariadb mysqldump -uroot -p1234 project_kanokpol_db > backup_$(date +%Y%m%d_%H%M%S).sql
```

---

## 📝 หมายเหตุ

- **Container Names:**
  - Web: `project_kanokpol_apache`
  - Database: `shop_mariadb`
  - phpMyAdmin: `shop_phpmyadmin`

- **Database Credentials:**
  - Host: `db` (จากภายใน container) หรือ `127.0.0.1:33306` (จาก Windows)
  - Username: `root`
  - Password: `1234`
  - Database: `project_kanokpol_db`

- **URLs:**
  - Web: `http://localhost`
  - phpMyAdmin: `http://localhost:8080`

