# Docker Scripts สำหรับ Laravel Project

## 📋 สรุป Scripts ที่มี

### 1. `docker-create-admin.bat` / `docker-create-admin.sh`
**วัตถุประสงค์**: สร้างหรืออัปเดต admin user (username: admin, password: 1234)

**วิธีใช้งาน**:
```bash
# Windows
docker-create-admin.bat

# Linux/Mac
chmod +x docker-create-admin.sh
./docker-create-admin.sh
```

**สิ่งที่ทำ**:
- สร้างหรืออัปเดต user แรกให้เป็น admin
- Username: `admin`
- Password: `1234` (hashed)
- Role: `admin`
- Is Active: `1`

---

### 2. `docker-artisan.bat` / `docker-artisan.sh`
**วัตถุประสงค์**: รัน Laravel Artisan commands ผ่าน Docker

**วิธีใช้งาน**:
```bash
# Windows
docker-artisan.bat [command] [options]

# Linux/Mac
chmod +x docker-artisan.sh
./docker-artisan.sh [command] [options]
```

**ตัวอย่าง**:
```bash
# Migration
docker-artisan.bat migrate
docker-artisan.bat migrate:fresh --seed

# Database
docker-artisan.bat db:seed
docker-artisan.bat db:seed --class=UserSeeder

# Cache
docker-artisan.bat cache:clear
docker-artisan.bat config:clear

# Routes
docker-artisan.bat route:list

# Tinker
docker-artisan.bat tinker
```

---

## 🔧 การตั้งค่า

### Windows
Scripts `.bat` พร้อมใช้งานทันที ไม่ต้องตั้งค่าอะไรเพิ่มเติม

### Linux/Mac
ให้สิทธิ์ execute กับ scripts (ครั้งแรกเท่านั้น):
```bash
chmod +x docker-create-admin.sh
chmod +x docker-artisan.sh
```

---

## 📝 หมายเหตุ

1. **ต้องมี Docker containers รันอยู่**: 
   - ตรวจสอบด้วย `docker-compose ps`
   - เริ่มต้นด้วย `docker-compose up -d`

2. **Container name**: 
   - Scripts ใช้ container name `project_kanokpol_apache`
   - ถ้าเปลี่ยนชื่อ container ต้องแก้ไข script

3. **Database Host**:
   - Default: `db` (Docker service name)
   - ถ้ารัน local (ไม่ใช้ Docker) ใช้ `--host=127.0.0.1`

---

## 🚀 ตัวอย่างการใช้งาน

### สร้าง Admin User
```bash
# Windows
docker-create-admin.bat

# Linux/Mac
./docker-create-admin.sh
```

### Migration และ Seed
```bash
# Windows
docker-artisan.bat migrate:fresh --seed

# Linux/Mac
./docker-artisan.sh migrate:fresh --seed
```

### Clear Cache
```bash
# Windows
docker-artisan.bat optimize:clear

# Linux/Mac
./docker-artisan.sh optimize:clear
```

---

## ❓ Troubleshooting

### Error: "container not found"
```bash
# ตรวจสอบว่า container รันอยู่หรือไม่
docker-compose ps

# ถ้าไม่รัน ให้ start
docker-compose up -d
```

### Error: "database connection failed"
```bash
# ตรวจสอบว่า database container รันอยู่
docker-compose ps db

# ตรวจสอบ logs
docker-compose logs db
```

### Script ไม่ทำงาน (Linux/Mac)
```bash
# ให้สิทธิ์ execute
chmod +x docker-create-admin.sh
chmod +x docker-artisan.sh
```
