# 🎯 คู่มือการแก้ไขปัญหา Vite Assets (404 Error)

## 📋 สรุปปัญหา

Browser พยายามโหลด assets จาก `http://192.168.1.222:5173/build/assets/...` แต่เกิด 404 เพราะ:
- Vite dev server ไม่ทำงาน
- Laravel ยังคิดว่าต้องใช้ dev server (มีไฟล์ `public/hot`)
- Browser cache เก็บ URL เก่าไว้

---

## ✅ การแก้ไขที่ถูกต้อง

### 1. ใช้ `@vite` Directive (สำคัญมาก!)

**✅ ถูกต้อง:**
```blade
@viteReactRefresh
@vite(['resources/css/app.css', 'resources/js/app.jsx'])
```

**❌ ผิด:**
```html
<link rel="stylesheet" href="/build/assets/app-CGKG8rmo.css">
<script src="/build/assets/app-BSXkc3pP.js"></script>
```

**เหตุผล:**
- `@vite` directive จะจัดการสลับเส้นทางระหว่าง Dev และ Production ให้อัตโนมัติ
- ถ้ามีไฟล์ `public/hot` → ใช้ Vite dev server (port 5173)
- ถ้าไม่มีไฟล์ `public/hot` → ใช้ production build จาก `public/build/`

---

### 2. ตรวจสอบสถานะปัจจุบัน

```bash
# ตรวจสอบว่า Laravel ใช้ dev server หรือ production build
docker exec project_kanokpol_apache test -f /var/www/html/public/hot && echo "DEV MODE" || echo "PRODUCTION MODE"
```

---

### 3. แก้ไขปัญหา 404

#### วิธีที่ 1: ใช้ Production Build (แนะนำสำหรับ Production)

```bash
# 1. ลบไฟล์ hot (บังคับให้ใช้ production build)
docker exec project_kanokpol_apache rm -f /var/www/html/public/hot

# 2. Build assets
docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm run build"

# 3. Clear cache
docker exec project_kanokpol_apache php artisan optimize:clear

# 4. Hard refresh browser (Ctrl+Shift+R)
```

#### วิธีที่ 2: ใช้ Script (ง่ายที่สุด)

```bash
docker-force-production.bat
```

---

## 🔍 ตรวจสอบ HTML Output

### Development Mode (มีไฟล์ `public/hot`):
```html
<!-- Laravel Vite plugin จะสร้าง HTML แบบนี้ -->
<script type="module" src="http://192.168.1.222:5173/@vite/client"></script>
<script type="module" src="http://192.168.1.222:5173/resources/js/app.jsx"></script>
```

### Production Mode (ไม่มีไฟล์ `public/hot`):
```html
<!-- Laravel Vite plugin จะสร้าง HTML แบบนี้ -->
<script type="module" src="/build/assets/app-[hash].js"></script>
<link rel="stylesheet" href="/build/assets/app-[hash].css">
```

---

## 🛠️ การตั้งค่า Vite

### `vite.config.js` - สำคัญ!

```javascript
export default defineConfig({
    plugins: [
        react({ jsxRuntime: 'automatic' }),  // ← ต้องอยู่ก่อน laravel()
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.jsx'],
            refresh: true,
        }),
        tailwindcss(),
    ],
    build: {
        // Production build settings
        target: ['es2015', 'edge88', 'firefox78', 'chrome87', 'safari14'],
        rollupOptions: {
            output: {
                chunkFileNames: 'assets/chunk-[name]-[hash].js',
                entryFileNames: 'assets/[name]-[hash].js',
                assetFileNames: 'assets/[name]-[hash].[ext]',
            },
        },
    },
    server: {
        // Development server settings
        host: "0.0.0.0",
        port: 5173,
        cors: {
            origin: [
                "http://192.168.1.222:80",
                "http://localhost:80",
                // ... other origins
            ],
            credentials: true,
        },
    },
});
```

---

## 📝 Checklist การแก้ไข

- [ ] ใช้ `@vite` directive ใน `app.blade.php` (ไม่ใช้ `<link>` หรือ `<script>` เอง)
- [ ] ลบไฟล์ `public/hot` (ถ้าต้องการใช้ production build)
- [ ] Build assets สำเร็จ (`npm run build`)
- [ ] มีไฟล์ `public/build/manifest.json`
- [ ] มีไฟล์ assets ใน `public/build/assets/`
- [ ] Clear Laravel cache (`php artisan optimize:clear`)
- [ ] Hard refresh browser (Ctrl+Shift+R)
- [ ] ตรวจสอบ HTML source ว่าใช้เส้นทางถูกต้อง

---

## 🚨 Troubleshooting

### ปัญหา: ยังโหลดจาก port 5173

**สาเหตุ:**
1. ไฟล์ `public/hot` ยังอยู่
2. Browser cache เก็บ URL เก่าไว้

**วิธีแก้:**
```bash
# 1. ลบไฟล์ hot
docker exec project_kanokpol_apache rm -f /var/www/html/public/hot

# 2. Clear Laravel cache
docker exec project_kanokpol_apache php artisan optimize:clear

# 3. Hard refresh browser
# Windows/Linux: Ctrl + Shift + R
# Mac: Cmd + Shift + R
```

---

### ปัญหา: Build ไม่สำเร็จ

**ตรวจสอบ:**
```bash
# ตรวจสอบ Node.js และ npm
docker exec project_kanokpol_apache node --version
docker exec project_kanokpol_apache npm --version

# ตรวจสอบ dependencies
docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm install"

# Build assets
docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm run build"
```

---

### ปัญหา: manifest.json ไม่มี

**วิธีแก้:**
```bash
# Build assets ใหม่
docker exec project_kanokpol_apache sh -c "cd /var/www/html && npm run build"

# ตรวจสอบ
docker exec project_kanokpol_apache test -f /var/www/html/public/build/manifest.json && echo "OK" || echo "MISSING"
```

---

## 📚 เอกสารเพิ่มเติม

- `FIX_404_ASSETS.md` - แก้ไขปัญหา 404 สำหรับ Assets
- `MOBILE_TROUBLESHOOTING.md` - แก้ไขปัญหาหน้าขาวบนมือถือ
- `docker-force-production.bat` - Script แก้ไขปัญหา 404

---

## ✅ สรุป

**สำคัญที่สุด:**
1. ✅ ใช้ `@vite` directive (ไม่ใช้ `<link>` หรือ `<script>` เอง)
2. ✅ ลบไฟล์ `public/hot` ถ้าต้องการใช้ production build
3. ✅ Build assets ก่อนใช้งาน (`npm run build`)
4. ✅ Hard refresh browser หลังแก้ไข

**Laravel Vite Plugin จะจัดการสลับเส้นทางระหว่าง Dev และ Production ให้อัตโนมัติ!**
