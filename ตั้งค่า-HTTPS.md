# การตั้งค่า HTTPS สำหรับ Docker

## 📋 ภาพรวม

ระบบจะใช้ **Nginx** เป็น Reverse Proxy หน้า Apache เพื่อจัดการ HTTPS

```
Internet → Nginx (Port 443/HTTPS) → Apache (Port 80/HTTP) → Laravel
```

---

## 🚀 ขั้นตอนการตั้งค่า

### 1. สร้าง SSL Certificate (Self-Signed)

#### วิธีที่ 1: ใช้ Docker (แนะนำ - ไม่ต้องติดตั้ง OpenSSL)

**Windows:**
```powershell
.\generate-ssl-docker.bat
```

**Linux/Mac:**
```bash
docker run --rm -v "$(pwd)/nginx/ssl:/ssl" alpine/openssl genrsa -out /ssl/key.pem 2048
docker run --rm -v "$(pwd)/nginx/ssl:/ssl" alpine/openssl req -new -x509 -key /ssl/key.pem -out /ssl/cert.pem -days 365 -subj "/C=TH/ST=Bangkok/L=Bangkok/O=Development/CN=localhost"
```

#### วิธีที่ 2: ใช้ OpenSSL โดยตรง (ต้องติดตั้ง OpenSSL ก่อน)

**Windows (PowerShell):**
```powershell
.\generate-ssl.bat
```

**Windows (CMD):**
```cmd
generate-ssl.bat
```

**Linux/Mac:**
```bash
chmod +x nginx/generate-ssl.sh
./nginx/generate-ssl.sh
```

**หมายเหตุ:** ถ้าไม่มี OpenSSL ให้ใช้วิธีที่ 1 (Docker) แทน

#### หรือสร้างด้วยมือ:
```bash
# สร้าง directory
mkdir -p nginx/ssl

# สร้าง Private Key
openssl genrsa -out nginx/ssl/key.pem 2048

# สร้าง Certificate
openssl req -new -x509 -key nginx/ssl/key.pem -out nginx/ssl/cert.pem -days 365 \
  -subj "/C=TH/ST=Bangkok/L=Bangkok/O=Development/CN=localhost"
```

---

### 2. เริ่ม Docker Services

```bash
docker-compose up -d
```

---

### 3. เข้าถึงเว็บไซต์

- **HTTPS:** https://localhost
- **HTTP:** http://localhost (จะ redirect ไป HTTPS อัตโนมัติ)

⚠️ **หมายเหตุ:** Browser จะแสดงคำเตือน "Not Secure" เพราะใช้ Self-Signed Certificate
- กด "Advanced" → "Proceed to localhost" เพื่อเข้าถึงได้

---

## 🔧 โครงสร้างไฟล์

```
project/
├── docker-compose.yml
├── nginx/
│   ├── nginx.conf          # Nginx configuration
│   └── ssl/
│       ├── cert.pem        # SSL Certificate
│       └── key.pem         # Private Key
└── generate-ssl.bat       # Script สร้าง SSL (Windows)
```

---

## 📝 การแก้ไข

### เปลี่ยน Domain Name

แก้ไขใน `nginx/nginx.conf`:
```nginx
server_name your-domain.com;
```

และสร้าง certificate ใหม่:
```bash
openssl req -new -x509 -key nginx/ssl/key.pem -out nginx/ssl/cert.pem -days 365 \
  -subj "/C=TH/ST=Bangkok/L=Bangkok/O=Development/CN=your-domain.com"
```

### ใช้ Let's Encrypt (Production)

สำหรับ Production ควรใช้ Let's Encrypt แทน Self-Signed:

1. ติดตั้ง Certbot
2. สร้าง certificate:
```bash
certbot certonly --standalone -d your-domain.com
```

3. แก้ไข `nginx/nginx.conf`:
```nginx
ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
```

---

## 🔍 ตรวจสอบ

### ตรวจสอบว่า Nginx ทำงาน:
```bash
docker ps | grep nginx
```

### ดู Logs:
```bash
docker logs project_kanokpol_nginx
```

### ทดสอบ HTTPS:
```bash
curl -k https://localhost
```

---

## ⚠️ ข้อควรระวัง

1. **Self-Signed Certificate:**
   - ใช้ได้เฉพาะ Development
   - Browser จะแสดงคำเตือน
   - ไม่เหมาะสำหรับ Production

2. **Production:**
   - ใช้ Let's Encrypt หรือ Certificate จาก CA
   - ตั้งค่า Domain Name ที่ถูกต้อง
   - เปิดพอร์ต 443 ใน Firewall

3. **Mobile Testing:**
   - ต้องใช้ IP Address แทน localhost
   - ตัวอย่าง: `https://192.168.1.222`
   - ต้อง accept certificate warning

---

## 🐛 แก้ไขปัญหา

### Nginx ไม่ start:
```bash
# ตรวจสอบว่า SSL files มีอยู่
ls -la nginx/ssl/

# ตรวจสอบ nginx config
docker exec project_kanokpol_nginx nginx -t
```

### Certificate expired:
```bash
# สร้างใหม่
generate-ssl.bat
docker-compose restart nginx
```

### Apache ไม่เชื่อมต่อ:
```bash
# ตรวจสอบว่า web service ทำงาน
docker ps | grep apache

# ตรวจสอบ logs
docker logs project_kanokpol_apache
```

