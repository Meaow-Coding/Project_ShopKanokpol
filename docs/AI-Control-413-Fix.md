# แก้ Error 413 (Payload Too Large)

เมื่ออัปโหลดรูปแล้วได้ **413** แปลว่า request ใหญ่เกินขีดจำกัดของ Server

---

## เกิดอะไรขึ้นบ้าง (สรุปทั้งระบบ)

### ลำดับการส่งรูปจาก Browser ถึง Laravel

```
[Browser] อัปโหลดรูป (เช่น 2.5 MB)
    ↓ POST /document-scan/scan (หรือ /admin/ai-control/test-prompt)
[Nginx]   รับ request ก่อน → ตรวจ client_max_body_size (ค่าเริ่มต้น 1M)
    ↓ ถ้าเกิน 1M → ตอบ 413 ทันที (ไม่ส่งต่อ)
[Apache]  รับจาก Nginx → ให้ PHP รัน Laravel
[PHP]     ตรวจ upload_max_filesize / post_max_size
    ↓ ถ้าเกิน → ก็จะ error
[Laravel] รับไฟล์และประมวลผล
```

ดังนั้น **ถ้า Nginx จำกัด 1M อยู่แล้ว** request รูป 2–3MB จะถูกตัดที่ Nginx เลย ไม่เคยถึง PHP/Laravel จึงขึ้น 413 แม้รูปจะ "ไม่เกิน 3MB" ตามที่ frontend กำหนด

### สิ่งที่เราทำในโปรเจกต์นี้ (Docker + Nginx + Apache + PHP)

| ชั้น | ปัญหา | การแก้ |
|------|--------|--------|
| **Frontend** | รูปใหญ่เกินไป / Server ตอบ 413 แล้วตอบเป็น HTML ไม่ใช่ JSON | จำกัดส่งไม่เกิน 3MB, บีบอัดรูปอัตโนมัติ (`compressImage.js`), อ่าน response เป็น text ก่อนแล้วค่อย parse + แสดงข้อความ 413 ให้ชัดว่าเป็น limit ของ Server |
| **Nginx** | ค่าเริ่มต้น `client_max_body_size = 1m` ตัด request ก่อนถึง Apache | ใน `nginx/nginx.conf` เพิ่ม `client_max_body_size 12M;` ในบล็อก `http { }` แล้ว restart container `nginx` |
| **PHP (ใน Docker)** | ค่าใน image อาจไม่พอ หรือแก้ใน host แล้วแต่ container ไม่ได้ใช้ | สร้างไฟล์ `uploads.ini` (upload_max_filesize = 10M, post_max_size = 12M) แล้ว mount เข้า container ใน `docker-compose.yml`: `./uploads.ini:/usr/local/etc/php/conf.d/uploads.ini` |
| **Docker** | ครั้งหนึ่งมีแค่ mount `uploads.ini` ไม่ได้ mount โค้ด Laravel → 403 | Mount โปรเจกต์เข้า container: `.:/var/www/html` และใช้ `apache/000-default.conf` ให้ DocumentRoot ชี้ไปที่ `public` + AllowOverride All |

หลังแก้ครบ: Browser ส่งรูปไม่เกิน 3MB → Nginx รับได้ (12M) → Apache/PHP รับได้ (10M/12M) → Laravel ประมวลผลได้ปกติ

---

## หน้าที่เกี่ยวข้อง

- **AI Control** (`/admin/ai-control`) – ทดสอบ Prompt ด้วยรูป
- **Document Scan** (`/document-scan/scan`) – แสกนเอกสารจากหน้าเลือกสินค้า (ProductSelect) และ DocumentScanModal (Gemini / Google Vision)

## สิ่งที่ทำใน Frontend แล้ว

- **บีบอัดรูปอัตโนมัติ:** ถ้ารูปเกิน 3MB จะบีบอัดให้ไม่เกิน 3MB ก่อนอัปโหลด (ใช้ `utils/compressImage.js` — canvas + JPEG quality และลดความละเอียด) ใน AI Control, ProductSelect และ DocumentScanModal
- จำกัดขนาดรูปที่ส่งขึ้น Server **ไม่เกิน 3MB** — พอให้อ่านได้ ไม่บีบจนเล็กเกินไป
- เมื่อ Server ส่ง 413 จะแสดงข้อความ: *"รูปภาพใหญ่เกินไป Server จำกัดขนาดไฟล์ กรุณาเลือกรูปไม่เกิน 3MB หรือลดความละเอียด"*
- ไม่ error "Server ส่ง response ที่ไม่ใช่ JSON" เมื่อ Server ส่งหน้า HTML แทน JSON (อ่าน response เป็น text ก่อน แล้วค่อย parse JSON)

## ถ้าต้องการอัปโหลดรูปใหญ่กว่า 5MB (ปรับที่ Server)

### PHP (ใช้กับ Laravel)

ใน `php.ini` หรือ `.user.ini` (ในโฟลเดอร์ `public/` บางโฮสต์):  
(สำหรับ limit 3MB ฝั่ง frontend ควรตั้งอย่างน้อย 4M)

```ini
upload_max_filesize = 10M
post_max_size = 12M
```

ต้องรีสตาร์ท PHP-FPM หรือเว็บเซิร์ฟเวอร์หลังแก้

### Nginx

ใน `server` หรือ `http`:

```nginx
client_max_body_size 12M;
```

แล้ว `nginx -s reload`

### Apache (.htaccess)

ใน `public/.htaccess` (ถ้าโฮสต์อนุญาต):

```apache
php_value upload_max_filesize 10M
php_value post_max_size 12M
```

---

หลังเพิ่ม limit ที่ Server แล้ว Backend รับรูปได้ถึง 10MB (ตาม rule ใน `AiControlController`: `max:10240` KB). Frontend จำกัดส่งไม่เกิน **3MB** เพื่อให้รูปพออ่านได้
