# สรุปการติดตั้ง Inertia.js + React สำหรับ Laravel

## 📋 ลำดับขั้นตอนการติดตั้ง

### ขั้นตอนที่ 1: ติดตั้ง Backend (Laravel)
1. ติดตั้ง `inertiajs/inertia-laravel` ผ่าน composer
   ```bash
   composer require inertiajs/inertia-laravel
   ```
   - **เวอร์ชันที่ติดตั้ง:** v2.0.11

2. สร้าง `HandleInertiaRequests` middleware
   - **ไฟล์:** `app/Http/Middleware/HandleInertiaRequests.php`
   - **Namespace:** `Inertia\Middleware` (v2.0 ใช้ `Inertia\Middleware` แทน `Inertia\Middleware\HandleInertiaRequests`)

3. เพิ่ม middleware ใน `bootstrap/app.php`
   ```php
   $middleware->web(append: [
       \App\Http\Middleware\HandleInertiaRequests::class,
   ]);
   ```

4. สร้าง root template
   - **ไฟล์:** `resources/views/app.blade.php`
   - **ต้องมี:** `@viteReactRefresh`, `@vite`, `@inertiaHead`, `@inertia`

---

### ขั้นตอนที่ 2: ติดตั้ง Frontend (React)
1. ติดตั้ง npm packages
   ```bash
   npm install @inertiajs/react@latest react react-dom
   npm install --save-dev @vitejs/plugin-react
   ```
   - **เวอร์ชันที่ติดตั้ง:**
     - `@inertiajs/react`: ^1.0.12
     - `react`: ^18.2.0
     - `react-dom`: ^18.2.0
     - `@vitejs/plugin-react`: ^4.2.1

2. ตั้งค่า Vite config
   - **ไฟล์:** `vite.config.js`
   - **ต้องมี:** React plugin อยู่ก่อน Laravel plugin
   - **ตั้งค่า:** `jsxRuntime: 'automatic'`

3. สร้างโครงสร้างไฟล์
   - `resources/js/app.jsx` (เปลี่ยนจาก `.js` เป็น `.jsx`)
   - `resources/js/Pages/` directory
   - `resources/js/Layouts/` directory

---

## 🐛 ปัญหาที่พบและวิธีแก้ไข

### ปัญหาที่ 1: Class "Inertia\Middleware\HandleInertiaRequests" not found

**สาเหตุ:**
- Inertia.js v2.0 เปลี่ยน namespace จาก `Inertia\Middleware\HandleInertiaRequests` เป็น `Inertia\Middleware`

**วิธีแก้ไข:**
```php
// เปลี่ยนจาก
use Inertia\Middleware\HandleInertiaRequests as Middleware;

// เป็น
use Inertia\Middleware;
```

**ไฟล์ที่แก้ไข:**
- `app/Http/Middleware/HandleInertiaRequests.php`

---

### ปัญหาที่ 2: CORS Error - Access to script blocked

**สาเหตุ:**
- Vite dev server ไม่ยอมให้ `localhost` เข้าถึง
- ใช้พอร์ต 80 แทน 8000

**วิธีแก้ไข:**
```javascript
// vite.config.js
cors: {
  origin: [
    "http://localhost:80",
    "http://127.0.0.1:80",
    "http://localhost",
    "http://127.0.0.1"
  ],
  credentials: true,
}
```

**ไฟล์ที่แก้ไข:**
- `vite.config.js`

---

### ปัญหาที่ 3: หน้าแสดง `@routes/web.php` แทนหน้าเว็บ

**สาเหตุ:**
- Blade template มี `@routes` directive แต่ไม่ได้ติดตั้ง Ziggy package

**วิธีแก้ไข:**
- ลบ `@routes` directive ออกจาก `app.blade.php`

**ไฟล์ที่แก้ไข:**
- `resources/views/app.blade.php`

---

### ปัญหาที่ 4: Failed to resolve import "@inertiajs/react"

**สาเหตุ:**
- Package ยังไม่ได้ติดตั้งจริงๆ ใน `node_modules`

**วิธีแก้ไข:**
```bash
npm install @inertiajs/react@1.0.12 --legacy-peer-deps
npm install
```

**ไฟล์ที่แก้ไข:**
- `package.json` (เพิ่ม dependencies)

---

### ปัญหาที่ 5: Uncaught SyntaxError: Unexpected token '<'

**สาเหตุ:**
- `app.js` มี JSX syntax แต่ไฟล์เป็น `.js` ซึ่ง Vite ไม่ compile JSX ในไฟล์ `.js`

**วิธีแก้ไข:**
1. เปลี่ยน `app.js` เป็น `app.jsx`
2. อัพเดท `vite.config.js` ให้ชี้ไปที่ `app.jsx`
3. อัพเดท `app.blade.php` ให้ชี้ไปที่ `app.jsx`

**ไฟล์ที่แก้ไข:**
- `resources/js/app.js` → `resources/js/app.jsx` (เปลี่ยนชื่อ)
- `vite.config.js`
- `resources/views/app.blade.php`

---

### ปัญหาที่ 6: @vitejs/plugin-react can't detect preamble

**สาเหตุ:**
1. ไม่มี `@viteReactRefresh` directive ใน Blade template
2. Plugin order ไม่ถูกต้อง (React plugin ควรอยู่ก่อน Laravel plugin)
3. React plugin ไม่ได้ตั้งค่าให้ใช้ automatic JSX runtime

**วิธีแก้ไข:**
1. เพิ่ม `@viteReactRefresh` ใน `app.blade.php` (ก่อน `@vite`)
2. เปลี่ยน plugin order ให้ React plugin อยู่ก่อน Laravel plugin
3. ตั้งค่า React plugin เป็น `jsxRuntime: 'automatic'`
4. เพิ่ม React import ในไฟล์ JSX ทั้งหมด

**ไฟล์ที่แก้ไข:**
- `resources/views/app.blade.php` - เพิ่ม `@viteReactRefresh`
- `vite.config.js` - เปลี่ยน plugin order และตั้งค่า `jsxRuntime: 'automatic'`
- `resources/js/app.jsx` - เพิ่ม `import React`
- `resources/js/Layouts/AppLayout.jsx` - เพิ่ม `import React`
- `resources/js/Pages/Welcome.jsx` - เพิ่ม `import React`

---

## 📊 Mapping ปัญหาและวิธีแก้ไข

| # | ปัญหา | สาเหตุ | วิธีแก้ไข | ไฟล์ที่แก้ไข | ผลลัพธ์ |
|---|-------|--------|----------|--------------|----------|
| 1 | Class "Inertia\Middleware\HandleInertiaRequests" not found | Inertia v2.0 เปลี่ยน namespace | เปลี่ยน import เป็น `Inertia\Middleware` | `app/Http/Middleware/HandleInertiaRequests.php` | ✅ แก้ไขสำเร็จ |
| 2 | CORS Error - Access blocked | Vite ไม่ยอมให้ localhost:80 เข้าถึง | เพิ่ม localhost:80 ใน CORS origins | `vite.config.js` | ✅ แก้ไขสำเร็จ |
| 3 | หน้าแสดง `@routes/web.php` | มี `@routes` แต่ไม่มี Ziggy | ลบ `@routes` directive | `resources/views/app.blade.php` | ✅ แก้ไขสำเร็จ |
| 4 | Failed to resolve "@inertiajs/react" | Package ไม่ได้ติดตั้ง | รัน `npm install` | `package.json` | ✅ แก้ไขสำเร็จ |
| 5 | Unexpected token '<' | JSX ในไฟล์ `.js` | เปลี่ยนเป็น `.jsx` | `resources/js/app.jsx`, `vite.config.js`, `app.blade.php` | ✅ แก้ไขสำเร็จ |
| 6 | can't detect preamble | ไม่มี `@viteReactRefresh` และ plugin order ผิด | เพิ่ม directive และเปลี่ยน plugin order | `app.blade.php`, `vite.config.js`, JSX files | ✅ แก้ไขสำเร็จ |

---

## ✅ สรุปการแก้ไขทั้งหมด

### Backend (Laravel)
1. ✅ ติดตั้ง `inertiajs/inertia-laravel` v2.0.11
2. ✅ สร้าง `HandleInertiaRequests` middleware
3. ✅ แก้ไข namespace ให้ตรงกับ Inertia v2.0
4. ✅ เพิ่ม middleware ใน `bootstrap/app.php`
5. ✅ สร้าง root template `app.blade.php`

### Frontend (React)
1. ✅ ติดตั้ง `@inertiajs/react` v1.0.12
2. ✅ ติดตั้ง `@vitejs/plugin-react` v4.2.1
3. ✅ ตั้งค่า Vite config ให้รองรับ React
4. ✅ เพิ่ม `@viteReactRefresh` directive
5. ✅ เปลี่ยน `app.js` เป็น `app.jsx`
6. ✅ เพิ่ม React import ในไฟล์ JSX ทั้งหมด
7. ✅ ตั้งค่า CORS ให้รองรับ localhost:80

### Configuration
1. ✅ ตั้งค่า React plugin เป็น `jsxRuntime: 'automatic'`
2. ✅ เปลี่ยน plugin order ให้ React อยู่ก่อน Laravel
3. ✅ ตั้งค่า CORS origins ให้รองรับหลายพอร์ต

---

## 📝 ไฟล์ที่สร้าง/แก้ไขทั้งหมด

### ไฟล์ใหม่
- `app/Http/Middleware/HandleInertiaRequests.php`
- `resources/views/app.blade.php`
- `resources/js/app.jsx` (เปลี่ยนจาก `.js`)
- `resources/js/Layouts/AppLayout.jsx`
- `resources/js/Pages/Welcome.jsx`
- `INERTIA_MIGRATION_CHECKLIST.md`
- `INERTIA_INSTALLATION_SUMMARY.md` (ไฟล์นี้)

### ไฟล์ที่แก้ไข
- `bootstrap/app.php` - เพิ่ม middleware
- `vite.config.js` - เพิ่ม React plugin และ CORS config
- `package.json` - เพิ่ม dependencies
- `composer.json` - เพิ่ม `inertiajs/inertia-laravel`
- `routes/web.php` - เพิ่ม route `/welcome` สำหรับทดสอบ

---

## 🎯 ผลลัพธ์สุดท้าย

✅ **สำเร็จ:** หน้า `/welcome` แสดงผลได้ถูกต้องแล้ว
- Inertia.js ทำงานได้
- React components render ได้
- Navigation ทำงานได้
- Fast Refresh (HMR) ทำงานได้

---

## 📚 เอกสารอ้างอิง

- [Inertia.js Documentation](https://inertiajs.com/)
- [Laravel Vite Plugin](https://laravel.com/docs/vite)
- [Vite React Plugin](https://github.com/vitejs/vite-plugin-react)
