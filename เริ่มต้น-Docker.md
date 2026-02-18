# 🚀 Docker Startup Guide

## 📋 คำตอบคำถาม

### 1. Docker HTTPS อยู่ส่วนเดียวกับ project_kanokpol หรือไม่?

**ใช่ครับ** ทั้งหมดอยู่ใน `docker-compose.yml` เดียวกัน:

```
project_kanokpol/
├── docker-compose.yml  ← ไฟล์เดียวจัดการทุกอย่าง
│   ├── db (MariaDB)
│   ├── web (Apache + PHP)
│   ├── nginx (HTTPS Reverse Proxy) ← เพิ่มใหม่
│   └── phpmyadmin
└── nginx/
    ├── nginx.conf
    └── ssl/
        ├── cert.pem
        └── key.pem
```

---

## 🔄 การทำงานเมื่อเปิดคอมใหม่

### สถานการณ์ที่ 1: Docker Desktop เปิดอัตโนมัติ

**ถ้าตั้งค่า Docker Desktop ให้เปิดอัตโนมัติ:**
- ✅ Docker Desktop เปิดอัตโนมัติเมื่อ login
- ✅ Containers เริ่มอัตโนมัติ (เพราะมี `restart: always`)
- ✅ **ไม่ต้องทำอะไร** - พร้อมใช้งานทันที

**ตั้งค่า Docker Desktop Auto-Start:**
1. เปิด Docker Desktop
2. ไปที่ Settings (⚙️)
3. เลือก "General"
4. เปิด "Start Docker Desktop when you log in"
5. กด "Apply & Restart"

---

### สถานการณ์ที่ 2: Docker Desktop ไม่เปิดอัตโนมัติ

**ต้องทำ 2 ขั้นตอน:**

1. **เปิด Docker Desktop** (รอให้เริ่มทำงาน)
2. **รันคำสั่ง:**
   ```powershell
   docker-compose up -d
   ```

---

## 🛠️ วิธีที่ 1: ตั้งค่า Docker Desktop Auto-Start (แนะนำ)

### Windows:

1. เปิด Docker Desktop
2. ไปที่ **Settings** (⚙️)
3. เลือก **General**
4. เปิด **"Start Docker Desktop when you log in"**
5. กด **"Apply & Restart"**

**ผลลัพธ์:**
- ✅ Docker Desktop เปิดอัตโนมัติเมื่อ login
- ✅ Containers เริ่มอัตโนมัติ
- ✅ พร้อมใช้งานทันที

---

## 🛠️ วิธีที่ 2: สร้าง Startup Script

### Windows - สร้างไฟล์ `start-docker.bat`:

```batch
@echo off
echo Starting Docker Services...
docker-compose up -d
echo.
echo Docker services started!
echo.
echo Services:
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
pause
```

**วิธีใช้:**
1. สร้างไฟล์ `start-docker.bat` ในโฟลเดอร์โปรเจกต์
2. สร้าง Shortcut ไปที่ Desktop
3. วาง Shortcut ใน Startup folder:
   - กด `Win + R`
   - พิมพ์: `shell:startup`
   - Copy shortcut ไปไว้ที่นั่น

---

## 🛠️ วิธีที่ 3: ใช้ Task Scheduler (Windows)

1. เปิด **Task Scheduler**
2. สร้าง **Basic Task**
3. ตั้งค่า:
   - **Trigger:** When I log on
   - **Action:** Start a program
   - **Program:** `C:\Program Files\Docker\Docker\Docker Desktop.exe`
4. สร้าง Task อีกตัวสำหรับ `docker-compose up -d`:
   - **Trigger:** When Docker Desktop starts
   - **Action:** Start a program
   - **Program:** `docker-compose`
   - **Arguments:** `up -d`
   - **Start in:** `C:\Laravel\Project_KNP\Project_ShopKanokpol`

---

## 📊 ตรวจสอบสถานะ

### ตรวจสอบว่า Containers ทำงานหรือไม่:

```powershell
docker ps
```

**ควรเห็น:**
```
NAMES                      STATUS          PORTS
project_kanokpol_nginx     Up 2 minutes    0.0.0.0:80->80/tcp, 0.0.0.0:443->443/tcp
project_kanokpol_apache    Up 2 minutes    80/tcp
shop_mariadb              Up 2 minutes    0.0.0.0:33306->3306/tcp
shop_phpmyadmin           Up 2 minutes    0.0.0.0:8080->80/tcp
```

### ตรวจสอบว่า Docker Desktop ทำงาน:

```powershell
docker info
```

---

## 🔍 Troubleshooting

### ปัญหา: Containers ไม่เริ่มอัตโนมัติ

**แก้ไข:**
```powershell
# ตรวจสอบว่า restart policy ถูกต้อง
docker inspect project_kanokpol_nginx | findstr RestartPolicy

# ควรเห็น: "RestartPolicy": "always"
```

### ปัญหา: Port ถูกใช้งานแล้ว

**แก้ไข:**
```powershell
# ตรวจสอบว่า port ถูกใช้งานหรือไม่
netstat -ano | findstr :443
netstat -ano | findstr :80

# ถ้ามี process อื่นใช้ port อยู่ ให้หยุดก่อน
```

### ปัญหา: Docker Desktop ไม่เริ่ม

**แก้ไข:**
1. ตรวจสอบว่า Docker Desktop ติดตั้งแล้ว
2. เปิด Task Manager → ดูว่า Docker Desktop ทำงานหรือไม่
3. Restart Docker Desktop

---

## 📝 สรุป

### ✅ ถ้าตั้งค่า Docker Desktop Auto-Start:
- **ไม่ต้องทำอะไร** - เปิดคอมแล้วใช้งานได้เลย

### ⚠️ ถ้าไม่ตั้งค่า Auto-Start:
- ต้องเปิด Docker Desktop ก่อน
- แล้วรัน `docker-compose up -d`

### 💡 แนะนำ:
**ตั้งค่า Docker Desktop Auto-Start** จะสะดวกที่สุด!

---

## 🎯 Quick Commands

```powershell
# เริ่ม services
docker-compose up -d

# หยุด services
docker-compose down

# ดูสถานะ
docker ps

# ดู logs
docker-compose logs -f

# Restart services
docker-compose restart
```

