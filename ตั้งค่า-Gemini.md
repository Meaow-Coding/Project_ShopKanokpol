# การตั้งค่า Gemini API สำหรับแสกนเอกสาร

## ขั้นตอนการตั้งค่า

### 1. รับ API Key จาก Google AI Studio

1. ไปที่ [Google AI Studio](https://makersuite.google.com/app/apikey)
2. สร้าง API Key ใหม่
3. คัดลอก API Key

### 2. เพิ่ม API Key ในไฟล์ .env

เพิ่มบรรทัดนี้ในไฟล์ `.env`:

```env
GEMINI_API_KEY=your_api_key_here
```

### 3. ตรวจสอบ Storage Link

รันคำสั่งนี้เพื่อสร้าง symbolic link สำหรับ storage:

```bash
docker exec project_kanokpol_apache php artisan storage:link
```

**หมายเหตุ:** ถ้าเห็น error "The [public/storage] link already exists." แสดงว่า link มีอยู่แล้ว ไม่ต้องกังวล

**ถ้าต้องการสร้างใหม่:**
```bash
# ลบ link เดิม
docker exec project_kanokpol_apache rm -f /var/www/html/public/storage

# สร้าง link ใหม่
docker exec project_kanokpol_apache php artisan storage:link
```

## วิธีใช้งาน

1. เข้าไปที่ `/document-scan`
2. อัพโหลดรูปภาพเอกสาร
3. กดปุ่ม "แสกนเอกสาร"
4. ระบบจะ:
   - แสกนเอกสารด้วย Gemini AI
   - เทียบชื่อสินค้ากับฐานข้อมูล
   - แสดงผล: บาร์โค้ด, จำนวน, ราคา

## โครงสร้างข้อมูลที่ Gemini จะแสกน

```json
{
  "items": [
    {
      "name": "ชื่อสินค้า",
      "quantity": จำนวน,
      "price": ราคา
    }
  ]
}
```

## หมายเหตุ

- รองรับไฟล์: JPEG, PNG, JPG, GIF
- ขนาดไฟล์สูงสุด: 10MB
- ระบบจะเทียบชื่อสินค้าด้วยความคล้ายกัน 70% ขึ้นไป
- บาร์โค้ด = code ของสินค้าในฐานข้อมูล

## Quota และ Rate Limits

### Free Tier Limits:
- **20 requests/วัน** สำหรับ `gemini-2.5-flash`
- ถ้าเกิน quota จะได้ error 429

### วิธีแก้ไข:

1. **รอให้ quota reset** (reset ทุกวัน)
2. **อัพเกรด Plan:**
   - ไปที่ [Google AI Studio Pricing](https://ai.google.dev/pricing)
   - เลือก plan ที่เหมาะสม
   - ตัวอย่าง: Pay-as-you-go ($0.10-$0.50 per 1M tokens)

3. **ลดการใช้ API:**
   - ใช้ Pre-filter ให้ดี (ลดจำนวนครั้งที่ต้องส่ง AI)
   - ถ้ามี 1 รายการ → ไม่ต้องส่ง AI
   - Batch matching (ส่งหลาย items พร้อมกัน)

### ตรวจสอบ Quota:
- ไปที่ [Google AI Studio Usage](https://ai.dev/usage?tab=rate-limit)
- ดู quota ที่เหลือ

## แก้ไขปัญหา Error 404

**สาเหตุหลัก:** Model name ไม่ถูกต้องหรือ API ไม่รองรับ model นั้น

**Error Message ที่อาจเจอ:**
```
models/gemini-1.5-flash is not found for API version v1beta
```

ถ้าเจอ error "ไม่สามารถเชื่อมต่อกับ Gemini API ได้: 404" ให้ตรวจสอบ:

1. **ตรวจสอบ API Key:**
   ```bash
   # ตรวจสอบว่า API key ถูกตั้งค่าใน .env
   docker exec project_kanokpol_apache grep GEMINI_API_KEY /var/www/html/.env
   ```

2. **ตรวจสอบว่า API Key ถูกต้อง:**
   - ไปที่ [Google AI Studio](https://makersuite.google.com/app/apikey)
   - ตรวจสอบว่า API key ยังใช้งานได้
   - ลองสร้าง API key ใหม่ถ้าจำเป็น

3. **ตรวจสอบ API Key Format:**
   - API key ควรเริ่มต้นด้วย `AIza...`
   - ไม่มีช่องว่างหรืออักขระพิเศษ
   - ตัวอย่าง: `GEMINI_API_KEY=AIzaSyDfvRGhvZ1q43tc9p4eFIZReDRQN-hgyqY`

4. **Clear Cache:**
   ```bash
   docker exec project_kanokpol_apache php artisan config:clear
   docker exec project_kanokpol_apache php artisan cache:clear
   ```

5. **ตรวจสอบ Logs:**
   ```bash
   docker exec project_kanokpol_apache tail -n 50 /var/www/html/storage/logs/laravel.log
   ```

6. **ตรวจสอบ Available Models:**
   ระบบจะลองใช้ models ต่อไปนี้ตามลำดับ:
   - `gemini-pro` (default)
   - `gemini-1.5-pro`
   - `gemini-1.5-flash`
   - `gemini-pro-vision`

   ถ้ายังไม่ได้ผล ลองตรวจสอบ models ที่ available:
   ```bash
   curl "https://generativelanguage.googleapis.com/v1beta/models?key=YOUR_API_KEY"
   ```

7. **แก้ไข Model Name (ถ้าจำเป็น):**
   แก้ไขใน `app/Services/GeminiService.php`:
   ```php
   $this->apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';
   ```
   
   เปลี่ยน `gemini-pro` เป็น model name ที่ต้องการ

