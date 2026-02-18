# การตั้งค่า Google Cloud Vision API สำหรับแสกนเอกสาร

## ขั้นตอนการตั้งค่า

### 1. สร้างโปรเจคใน Google Cloud Console

1. ไปที่ [Google Cloud Console](https://console.cloud.google.com/)
2. สร้างโปรเจคใหม่ (หรือเลือกโปรเจคที่มีอยู่)
3. เปิดใช้งาน **Cloud Vision API**:
   - ไปที่ [API Library](https://console.cloud.google.com/apis/library)
   - ค้นหา "Cloud Vision API"
   - กด "Enable"

### 2. สร้าง API Key

1. ไปที่ [Credentials](https://console.cloud.google.com/apis/credentials)
2. กด "Create Credentials" → "API Key"
3. คัดลอก API Key ที่สร้างขึ้น
4. (แนะนำ) จำกัดการใช้งาน API Key:
   - กด "Restrict Key"
   - ใน "API restrictions" เลือก "Restrict key"
   - เลือกเฉพาะ "Cloud Vision API"
   - กด "Save"

### 3. เพิ่ม API Key ในไฟล์ .env

เพิ่มบรรทัดนี้ในไฟล์ `.env`:

```env
GOOGLE_VISION_API_KEY=your_api_key_here
```

**ตัวอย่าง:**
```env
GOOGLE_VISION_API_KEY=AIzaSyDfvRGhvZ1q43tc9p4eFIZReDRQN-hgyqY
```

### 4. Clear Cache (ถ้าจำเป็น)

```bash
docker exec project_kanokpol_apache php artisan config:clear
docker exec project_kanokpol_apache php artisan cache:clear
```

## วิธีใช้งาน

1. ไปที่หน้าเลือกสินค้า
2. กดปุ่ม "แสกนเอกสาร"
3. เลือก "Google Vision" ใน toggle
4. อัพโหลดรูปภาพเอกสาร
5. ระบบจะ:
   - แสกนเอกสารด้วย Google Vision API (OCR)
   - แสดง raw text ที่แก้ไขได้
   - Parse ข้อความเป็นรายการสินค้า (rule-based)
   - Match สินค้ากับฐานข้อมูล (rule-based)
   - แสดงผล: ชื่อสินค้า, จำนวน, ราคา, หน่วย

## ความแตกต่างระหว่าง Gemini และ Google Vision

### Gemini
- ใช้ AI ในการแสกนและ parse เป็น JSON
- ต้องใช้ AI quota (20 requests/day ฟรี)
- ทำงานได้ดีกับเอกสารที่ซับซ้อน
- ไม่สามารถแก้ไข raw text ได้

### Google Vision
- ใช้ OCR แปลงรูปเป็น text
- Quota สูงกว่า (1,000 requests/month ฟรี)
- ใช้ rule-based parsing (ยืดหยุ่นได้)
- สามารถแก้ไข raw text ก่อน parse
- รองรับการอ่านลายมือ

## Quota และ Rate Limits

### Free Tier
- **1,000 requests/month** ฟรี
- หลังจากนั้น: $1.50 ต่อ 1,000 requests

### Rate Limits
- ไม่มี rate limit ที่ชัดเจน แต่แนะนำไม่เกิน 600 requests/minute

### ตรวจสอบ Quota
1. ไปที่ [Google Cloud Console](https://console.cloud.google.com/)
2. เลือกโปรเจค
3. ไปที่ "APIs & Services" → "Dashboard"
4. เลือก "Cloud Vision API"
5. ดู "Quotas" tab

## การแก้ไขปัญหา

### 1. ตรวจสอบ API Key

```bash
# ตรวจสอบว่า API key ถูกตั้งค่าใน .env
docker exec project_kanokpol_apache grep GOOGLE_VISION_API_KEY /var/www/html/.env
```

### 2. ตรวจสอบว่า API Key ถูกต้อง

- ไปที่ [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
- ตรวจสอบว่า API key ยังใช้งานได้
- ลองสร้าง API key ใหม่ถ้าจำเป็น

### 3. ตรวจสอบ API Key Format

- API key ควรเริ่มต้นด้วย `AIza...`
- ไม่มีช่องว่างหรืออักขระพิเศษ
- ตัวอย่าง: `GOOGLE_VISION_API_KEY=AIzaSyDfvRGhvZ1q43tc9p4eFIZReDRQN-hgyqY`

### 4. ตรวจสอบว่า Cloud Vision API เปิดใช้งานแล้ว

1. ไปที่ [API Library](https://console.cloud.google.com/apis/library)
2. ค้นหา "Cloud Vision API"
3. ตรวจสอบว่าแสดง "Enabled"

### 5. Clear Cache

```bash
docker exec project_kanokpol_apache php artisan config:clear
docker exec project_kanokpol_apache php artisan cache:clear
```

### 6. ตรวจสอบ Logs

```bash
docker exec project_kanokpol_apache tail -n 50 /var/www/html/storage/logs/laravel.log
```

### 7. ทดสอบ API Key ด้วย curl

```bash
curl -X POST \
  "https://vision.googleapis.com/v1/images:annotate?key=YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "requests": [
      {
        "image": {
          "content": "base64_encoded_image_here"
        },
        "features": [
          {
            "type": "TEXT_DETECTION"
          }
        ]
      }
    ]
  }'
```

## ข้อผิดพลาดที่พบบ่อย

### "GOOGLE_VISION_API_KEY ไม่ได้ตั้งค่าไว้ใน .env"
- **สาเหตุ:** ไม่ได้เพิ่ม `GOOGLE_VISION_API_KEY` ในไฟล์ `.env`
- **แก้ไข:** เพิ่ม `GOOGLE_VISION_API_KEY=your_api_key_here` ในไฟล์ `.env`

### "API key not valid"
- **สาเหตุ:** API key ไม่ถูกต้อง หรือไม่ได้เปิดใช้งาน Cloud Vision API
- **แก้ไข:** 
  1. ตรวจสอบ API key ใน Google Cloud Console
  2. ตรวจสอบว่า Cloud Vision API เปิดใช้งานแล้ว
  3. ลองสร้าง API key ใหม่

### "Quota exceeded"
- **สาเหตุ:** ใช้ quota เกิน 1,000 requests/month
- **แก้ไข:** 
  1. รอให้ quota reset (เดือนถัดไป)
  2. หรือ upgrade เป็น paid plan

### "Permission denied"
- **สาเหตุ:** API key ไม่มีสิทธิ์เข้าถึง Cloud Vision API
- **แก้ไข:** 
  1. ตรวจสอบว่า Cloud Vision API เปิดใช้งานแล้ว
  2. ตรวจสอบ API key restrictions

## หมายเหตุ

- รองรับไฟล์: JPEG, PNG, JPG, GIF
- ขนาดไฟล์สูงสุด: 10MB
- Google Vision จะ return raw text (ไม่ใช่ JSON)
- ระบบจะใช้ rule-based parsing เพื่อแปลง raw text เป็นรายการสินค้า
- ระบบจะใช้ rule-based matching เพื่อ match สินค้ากับฐานข้อมูล

## เอกสารเพิ่มเติม

- [Google Cloud Vision API Documentation](https://cloud.google.com/vision/docs)
- [Pricing](https://cloud.google.com/vision/pricing)
- [API Reference](https://cloud.google.com/vision/docs/reference/rest)

