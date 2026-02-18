# 🚀 คู่มือการ Deploy ระบบให้เข้าถึงได้จากทุกที่

## 📋 ภาพรวม

โปรเจกต์นี้ใช้ **Docker Compose** ดังนั้นสามารถ deploy ได้หลายทางเลือก

---

## 🎯 ทางเลือกสำหรับ Deploy

### 1. VPS (Virtual Private Server) - **แนะนำ**

**ราคา:** ~200-500 บาท/เดือน  
**ตัวอย่าง:** DigitalOcean, Linode, Vultr, AWS EC2, Google Cloud

#### ข้อดี:
- ✅ ควบคุมได้เต็มที่
- ✅ ใช้ Docker Compose เหมือนปัจจุบันได้เลย
- ✅ ประสิทธิภาพดี ราคาไม่แพง
- ✅ ขยายสเปคได้เมื่อต้องการ

#### ข้อเสีย:
- ⚠️ ต้องติดตั้งและดูแลเอง
- ⚠️ ต้องมีความรู้ Linux พื้นฐาน

#### ขั้นตอนการ Deploy:

##### 1.1 สร้าง VPS Server

**DigitalOcean (แนะนำ - ใช้ง่าย):**
1. สมัครสมาชิกที่ https://www.digitalocean.com
2. สร้าง Droplet (VPS):
   - OS: Ubuntu 22.04 LTS
   - Plan: Basic ($6/เดือน = ~200 บาท)
   - Region: Singapore (ใกล้ไทย)
   - Authentication: SSH keys (แนะนำ) หรือ Password
3. รอ 1-2 นาที สร้างเสร็จ

**AWS EC2:**
1. สมัคร AWS Free Tier (12 เดือนแรกฟรี)
2. สร้าง EC2 Instance:
   - OS: Amazon Linux หรือ Ubuntu
   - Instance Type: t2.micro (ฟรี) หรือ t3.small
   - Security Group: เปิด Port 80, 443, 22 (SSH)
3. สร้าง Key Pair สำหรับ SSH

##### 1.2 เชื่อมต่อ VPS ผ่าน SSH

**Windows (PowerShell):**
```powershell
# ถ้าใช้ Password
ssh root@YOUR_SERVER_IP

# ถ้าใช้ SSH Key (AWS EC2)
ssh -i path/to/your-key.pem ubuntu@YOUR_SERVER_IP
```

**Linux/Mac:**
```bash
ssh root@YOUR_SERVER_IP
# หรือ
ssh -i path/to/your-key.pem ubuntu@YOUR_SERVER_IP
```

##### 1.3 ติดตั้ง Docker และ Docker Compose

**Ubuntu/Debian:**
```bash
# อัพเดทระบบ
sudo apt update && sudo apt upgrade -y

# ติดตั้ง Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# ติดตั้ง Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# ตรวจสอบการติดตั้ง
docker --version
docker-compose --version
```

**Amazon Linux 2:**
```bash
# ติดตั้ง Docker
sudo yum install docker -y
sudo service docker start
sudo usermod -a -G docker ec2-user

# ติดตั้ง Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Logout และ Login ใหม่
exit
```

##### 1.4 อัพโหลดโปรเจกต์ไปที่ VPS

**วิธีที่ 1: ใช้ Git (แนะนำ)**
```bash
# บน VPS
cd /var/www  # หรือ directory อื่น
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git project_kanokpol
cd project_kanokpol
```

**วิธีที่ 2: ใช้ SCP (จากเครื่องของคุณ)**
```bash
# Windows (PowerShell)
scp -r C:\Laravel\Project_KNP\Project_ShopKanokpol root@YOUR_SERVER_IP:/var/www/

# Linux/Mac
scp -r /path/to/project root@YOUR_SERVER_IP:/var/www/
```

**วิธีที่ 3: ใช้ SFTP (WinSCP, FileZilla)**
- Host: YOUR_SERVER_IP
- Username: root (หรือ ubuntu/ec2-user)
- Password: YOUR_PASSWORD
- Upload โฟลเดอร์โปรเจกต์ทั้งหมด

##### 1.5 ตั้งค่า Environment Variables

```bash
# บน VPS
cd /var/www/project_kanokpol  # หรือ path ที่อัพโหลด

# คัดลอก .env.example เป็น .env
cp .env.example .env  # ถ้ามี
# หรือสร้าง .env ใหม่

# แก้ไข .env
nano .env
```

**ตั้งค่า .env:**
```env
APP_NAME="Project Kanokpol"
APP_ENV=production
APP_KEY=base64:YOUR_APP_KEY_HERE
APP_DEBUG=false
APP_URL=https://YOUR_DOMAIN.com

DB_CONNECTION=mysql
DB_HOST=db
DB_PORT=3306
DB_DATABASE=project_kanokpol_db
DB_USERNAME=root
DB_PASSWORD=1234

# API Keys
GOOGLE_VISION_API_KEY=your_google_vision_api_key
GEMINI_API_KEY=your_gemini_api_key

# File Storage
FILESYSTEM_DISK=local
```

**สร้าง APP_KEY:**
```bash
php artisan key:generate
# หรือ
docker-compose exec web php artisan key:generate
```

##### 1.6 ตั้งค่า SSL Certificate (Let's Encrypt - ฟรี)

**ติดตั้ง Certbot:**
```bash
sudo apt install certbot -y
# หรือ
sudo yum install certbot -y
```

**ขอ SSL Certificate:**
```bash
# ต้องมี Domain name ก่อน (ซื้อจาก Namecheap, GoDaddy, etc.)
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com
```

**แก้ไข nginx.conf:**
```nginx
server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # ... rest of config
}
```

**อัพเดท docker-compose.yml:**
```yaml
nginx:
  volumes:
    - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
    - /etc/letsencrypt:/etc/letsencrypt:ro  # เพิ่ม Let's Encrypt certificates
```

##### 1.7 รัน Docker Compose

```bash
# Build images (ครั้งแรก)
docker-compose build

# Start services
docker-compose up -d

# ตรวจสอบ logs
docker-compose logs -f

# ตรวจสอบ containers
docker-compose ps
```

##### 1.8 ตั้งค่า Domain Name (ถ้ามี)

**ซื้อ Domain:**
- Namecheap, GoDaddy, PANTIP, etc.
- ราคา: ~300-500 บาท/ปี

**ตั้งค่า DNS:**
```
Type: A
Name: @
Value: YOUR_SERVER_IP
TTL: 3600

Type: A
Name: www
Value: YOUR_SERVER_IP
TTL: 3600
```

##### 1.9 เปิด Firewall Ports

**UFW (Ubuntu):**
```bash
sudo ufw allow 22/tcp   # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS
sudo ufw enable
```

**AWS EC2 Security Group:**
- ไปที่ EC2 Console → Security Groups
- Edit Inbound Rules:
  - Port 22 (SSH) - Source: Your IP
  - Port 80 (HTTP) - Source: 0.0.0.0/0
  - Port 443 (HTTPS) - Source: 0.0.0.0/0

##### 1.10 ตั้งค่า Auto-restart (เมื่อ VPS Reboot)

```bash
# Docker Compose จะ auto-restart อัตโนมัติ (มี restart: always)
# แต่ต้องแน่ใจว่า Docker service ทำงานเมื่อ reboot

sudo systemctl enable docker
sudo systemctl enable docker-compose  # ถ้ามี
```

---

### 2. Cloud Platform (PaaS) - แนะนำสำหรับผู้เริ่มต้น

**ราคา:** ฟรี (Free Tier) หรือ ~200-500 บาท/เดือน

#### 2.1 Railway (แนะนำ - ใช้ง่ายมาก)

**ข้อดี:**
- ✅ Deploy ได้ง่ายมาก (เชื่อม Git แล้ว deploy อัตโนมัติ)
- ✅ มี Free Tier ($5 credit/เดือน)
- ✅ รองรับ Docker Compose

**ขั้นตอน:**
1. สมัครที่ https://railway.app
2. สร้าง New Project
3. เลือก "Deploy from GitHub repo"
4. เลือก Repository ของคุณ
5. Railway จะ detect `docker-compose.yml` อัตโนมัติ
6. ตั้งค่า Environment Variables
7. Deploy!

**หมายเหตุ:** Railway จะให้ Domain (railway.app) ฟรี หรือสามารถใช้ Custom Domain ได้

#### 2.2 Render

**ข้อดี:**
- ✅ มี Free Tier
- ✅ รองรับ Docker

**ขั้นตอน:**
1. สมัครที่ https://render.com
2. สร้าง New Web Service
3. เชื่อม GitHub
4. ตั้งค่า:
   - Build Command: `docker-compose build`
   - Start Command: `docker-compose up`
5. Deploy!

---

### 3. Self-hosted (ที่บ้าน/ออฟฟิศ)

**ราคา:** 0 บาท (ใช้คอมที่มีอยู่)

#### ขั้นตอน:

##### 3.1 ตั้งค่า Static IP (หรือ Dynamic DNS)

**Static IP:**
- ติดต่อ ISP (AIS, True, 3BB, etc.)
- ราคา: ~100-300 บาท/เดือน

**Dynamic DNS (ถ้าไม่มี Static IP):**
- ใช้บริการฟรี: No-IP, DuckDNS
- ติดตั้ง DDNS client บนเราเตอร์

##### 3.2 ตั้งค่า Port Forwarding (เราเตอร์)

1. เข้า Router Admin Panel (192.168.1.1 หรือตาม manual)
2. ไปที่ Port Forwarding / Virtual Server
3. เพิ่ม Rules:
   - Port 80 → YOUR_LOCAL_IP:80
   - Port 443 → YOUR_LOCAL_IP:443
   - Port 22 (SSH) → YOUR_LOCAL_IP:22 (ถ้าต้องการ)

##### 3.3 ตั้งค่า Firewall (Windows/Linux)

**Windows:**
```powershell
# เปิด Port ใน Windows Firewall
New-NetFirewallRule -DisplayName "HTTP" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow
New-NetFirewallRule -DisplayName "HTTPS" -Direction Inbound -Protocol TCP -LocalPort 443 -Action Allow
```

**Linux:**
```bash
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

##### 3.4 ตั้งค่า Dynamic DNS (ถ้าต้องการ)

**DuckDNS (ฟรี):**
1. สมัครที่ https://www.duckdns.org
2. สร้าง Subdomain (เช่น: myproject.duckdns.org)
3. ติดตั้ง DuckDNS client บนคอมหรือเราเตอร์

##### 3.5 Deploy เหมือน VPS

- ใช้คำสั่งเดียวกับ VPS
- แต่เข้าถึงผ่าน Public IP หรือ DDNS domain

---

## 🔒 ความปลอดภัย

### 1. เปลี่ยน Password ตั้งต้น

```bash
# VPS
passwd root

# Database (ใน docker-compose.yml)
# เปลี่ยน MYSQL_ROOT_PASSWORD จาก 1234 เป็น password ที่แข็งแรง
```

### 2. ใช้ SSH Keys แทน Password

```bash
# สร้าง SSH Key (บนเครื่องของคุณ)
ssh-keygen -t rsa -b 4096

# Copy ไปที่ VPS
ssh-copy-id root@YOUR_SERVER_IP

# ปิด Password Authentication (บน VPS)
sudo nano /etc/ssh/sshd_config
# ตั้งค่า: PasswordAuthentication no
sudo systemctl restart sshd
```

### 3. ตั้งค่า Fail2Ban (ป้องกัน Brute Force)

```bash
sudo apt install fail2ban -y
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

### 4. ตั้งค่า Firewall

```bash
# UFW (Ubuntu)
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### 5. ใช้ SSL Certificate (Let's Encrypt)

- ดูขั้นตอนในส่วน VPS (1.6)

---

## 📊 เปรียบเทียบทางเลือก

| ทางเลือก | ราคา/เดือน | ความยาก | ควบคุมได้ | แนะนำ |
|---------|-----------|---------|----------|-------|
| **VPS** | 200-500 บาท | ⭐⭐⭐ | สูงมาก | ✅ **แนะนำ** |
| **Railway/Render** | ฟรี-500 บาท | ⭐ | ปานกลาง | ✅ แนะนำสำหรับผู้เริ่มต้น |
| **Self-hosted** | 0-300 บาท | ⭐⭐⭐⭐ | สูงมาก | ⚠️ สำหรับผู้มีประสบการณ์ |
| **Shared Hosting** | 100-500 บาท | ⭐⭐ | ต่ำ | ❌ ไม่แนะนำ (ไม่รองรับ Docker) |

---

## 🎯 คำแนะนำ

### สำหรับผู้เริ่มต้น:
👉 **Railway** หรือ **Render** (ง่าย, deploy ได้เร็ว)

### สำหรับผู้ที่มีประสบการณ์:
👉 **VPS (DigitalOcean)** (ควบคุมได้เต็มที่, ราคาดี, ขยายได้)

### สำหรับทีม/บริษัท:
👉 **VPS (AWS EC2, Google Cloud)** (มี tools ครบ, รองรับขนาดใหญ่)

---

## 📝 Checklist สำหรับ Deploy

- [ ] เลือก Platform (VPS/Cloud/Self-hosted)
- [ ] สร้าง Server/Account
- [ ] ติดตั้ง Docker & Docker Compose
- [ ] อัพโหลดโปรเจกต์
- [ ] ตั้งค่า .env
- [ ] ตั้งค่า SSL Certificate (Let's Encrypt)
- [ ] ตั้งค่า Domain Name (ถ้ามี)
- [ ] เปิด Firewall Ports
- [ ] ตั้งค่า Auto-restart
- [ ] ทดสอบการเข้าถึงจากภายนอก
- [ ] ตั้งค่าความปลอดภัย (SSH, Firewall, Fail2Ban)
- [ ] Backup Database และ Files

---

## 🆘 Troubleshooting

### ไม่สามารถเข้าถึงได้จากภายนอก?

1. **ตรวจสอบ Firewall:**
   ```bash
   sudo ufw status
   sudo iptables -L -n
   ```

2. **ตรวจสอบ Docker Containers:**
   ```bash
   docker-compose ps
   docker-compose logs
   ```

3. **ตรวจสอบ Port Forwarding (Self-hosted):**
   - ตรวจสอบว่าเราเตอร์ตั้งค่า Port Forwarding ถูกต้อง
   - ตรวจสอบว่า Firewall บนคอมเปิด Port

4. **ตรวจสอบ Domain DNS:**
   ```bash
   nslookup yourdomain.com
   ping yourdomain.com
   ```

### SSL Certificate ไม่ทำงาน?

1. **ตรวจสอบ Certificate:**
   ```bash
   sudo certbot certificates
   ```

2. **Renew Certificate:**
   ```bash
   sudo certbot renew
   ```

3. **ตั้งค่า Auto-renew:**
   ```bash
   sudo crontab -e
   # เพิ่ม: 0 0 * * * certbot renew --quiet
   ```

---

## 📚 Resources

- **DigitalOcean:** https://www.digitalocean.com
- **Railway:** https://railway.app
- **Render:** https://render.com
- **Let's Encrypt:** https://letsencrypt.org
- **Docker Documentation:** https://docs.docker.com

---

**หมายเหตุ:** ไฟล์นี้เป็นคู่มือพื้นฐาน สามารถปรับแต่งตามความต้องการได้

