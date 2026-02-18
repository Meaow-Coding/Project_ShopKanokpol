# แก้ไขปัญหา ERR_ABORTED 404 สำหรับ Assets

## 🔍 สาเหตุของปัญหา

Browser พยายามโหลด assets จาก Vite dev server (`http://192.168.1.222:5173/build/assets/...`) แต่:
- Vite dev server ไม่ทำงาน
- หรือ Laravel ยังคิดว่าต้องใช้ dev server (มีไฟล์ `public/hot`)

## ✅ วิธีแก้ไข

### ขั้นตอนที่ 1: ตรวจสอบและลบไฟล์ `public/hot`

```bash
docker exec project_kanokpol_apache rm -f /var/www/html/public/hot
```

ไฟล์ `public/hot` บอก Laravel ให้ใช้ Vite dev server แทน production build

### ขั้นตอนที่ 2: Build Production Assets

```bash
docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm run build"
```

### ขั้นตอนที่ 3: ตรวจสอบ Build

```bash
# ตรวจสอบ manifest.json
docker exec project_kanokpol_apache test -f /var/www/html/public/build/manifest.json && echo "OK" || echo "MISSING"

# ดู assets ที่ build แล้ว
docker exec project_kanokpol_apache ls -lh /var/www/html/public/build/assets/
```

### ขั้นตอนที่ 4: Clear Cache

```bash
docker exec project_kanokpol_apache php artisan optimize:clear
```

### ขั้นตอนที่ 5: Hard Refresh Browser

- **Windows/Linux**: `Ctrl + Shift + R` หรือ `Ctrl + F5`
- **Mac**: `Cmd + Shift + R`
- **Mobile**: Clear browser cache หรือ hard refresh

---

## 🚀 Script ที่สร้างไว้

### Windows:
```bash
docker-force-production.bat
```

Script นี้จะ:
1. ลบไฟล์ `public/hot`
2. ตรวจสอบ build directory
3. Build assets (ถ้ายังไม่มี)
4. Clear cache
5. ตรวจสอบ production mode

---

## 📝 หมายเหตุ

- **Laravel Vite Plugin** จะตรวจสอบไฟล์ `public/hot`:
  - ถ้ามีไฟล์ `public/hot` → ใช้ Vite dev server (port 5173)
  - ถ้าไม่มีไฟล์ `public/hot` → ใช้ production build จาก `public/build/`

- **Production Build** ใช้ไฟล์จาก:
  - `public/build/manifest.json` (บอกว่าไฟล์ไหนคืออะไร)
  - `public/build/assets/*.js` และ `public/build/assets/*.css`

- **Browser Cache** อาจเก็บ URL เก่าที่ชี้ไปที่ dev server ไว้ ต้อง hard refresh

---

## 🔧 Troubleshooting

### ถ้ายังโหลดจาก port 5173:

1. **ตรวจสอบว่าไม่มีไฟล์ `public/hot`:**
   ```bash
   docker exec project_kanokpol_apache test -f /var/www/html/public/hot && echo "EXISTS - REMOVE IT!" || echo "OK"
   ```

2. **ตรวจสอบ manifest.json:**
   ```bash
   docker exec project_kanokpol_apache cat /var/www/html/public/build/manifest.json
   ```

3. **Clear browser cache:**
   - เปิด DevTools (F12)
   - Right-click ปุ่ม Refresh
   - เลือก "Empty Cache and Hard Reload"

4. **ตรวจสอบ HTML source:**
   - ดู source code ของหน้าเว็บ (Ctrl+U)
   - ตรวจสอบว่า `<script>` และ `<link>` ชี้ไปที่ `/build/assets/...` ไม่ใช่ `http://192.168.1.222:5173/...`

---

## ✅ Checklist

- [ ] ลบไฟล์ `public/hot`
- [ ] Build assets สำเร็จ (`npm run build`)
- [ ] มีไฟล์ `public/build/manifest.json`
- [ ] มีไฟล์ assets ใน `public/build/assets/`
- [ ] Clear Laravel cache
- [ ] Hard refresh browser
- [ ] ทดสอบบนมือถือ
