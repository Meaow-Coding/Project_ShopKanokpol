# Inertia.js + React Troubleshooting Map

## 🔄 Flow Chart การแก้ไขปัญหา

```
เริ่มต้น
  ↓
ติดตั้ง Inertia Laravel
  ↓
[ปัญหา 1] Class not found?
  ├─ แก้ไข: เปลี่ยน namespace เป็น Inertia\Middleware
  └─ ✅ แก้ไขสำเร็จ
  ↓
ติดตั้ง React packages
  ↓
[ปัญหา 2] CORS Error?
  ├─ แก้ไข: เพิ่ม localhost:80 ใน CORS origins
  └─ ✅ แก้ไขสำเร็จ
  ↓
[ปัญหา 3] หน้าแสดง @routes?
  ├─ แก้ไข: ลบ @routes directive
  └─ ✅ แก้ไขสำเร็จ
  ↓
[ปัญหา 4] Failed to resolve @inertiajs/react?
  ├─ แก้ไข: npm install --legacy-peer-deps
  └─ ✅ แก้ไขสำเร็จ
  ↓
[ปัญหา 5] Unexpected token '<'?
  ├─ แก้ไข: เปลี่ยน app.js เป็น app.jsx
  └─ ✅ แก้ไขสำเร็จ
  ↓
[ปัญหา 6] can't detect preamble?
  ├─ แก้ไข 1: เพิ่ม @viteReactRefresh
  ├─ แก้ไข 2: เปลี่ยน plugin order
  ├─ แก้ไข 3: ตั้งค่า jsxRuntime: 'automatic'
  └─ ✅ แก้ไขสำเร็จ
  ↓
✅ ทำงานได้แล้ว!
```

---

## 🗺️ Dependency Map

```
Laravel Application
  ├─ Inertia Laravel (Backend)
  │   ├─ HandleInertiaRequests Middleware
  │   └─ Inertia::render() helper
  │
  └─ React Application (Frontend)
      ├─ @inertiajs/react
      │   ├─ createInertiaApp()
      │   ├─ Head, Link, router
      │   └─ usePage() hook
      │
      ├─ React + React DOM
      │   ├─ JSX compilation
      │   └─ Component rendering
      │
      └─ Vite Build System
          ├─ @vitejs/plugin-react
          │   ├─ JSX transformation
          │   └─ Fast Refresh (HMR)
          │
          ├─ laravel-vite-plugin
          │   ├─ Asset compilation
          │   └─ Hot Module Replacement
          │
          └─ @viteReactRefresh
              └─ React Refresh runtime injection
```

---

## 🔍 Problem-Solution Matrix

| Problem ID | Error Message | Root Cause | Solution | Files Changed | Status |
|------------|---------------|------------|----------|---------------|--------|
| P1 | `Class "Inertia\Middleware\HandleInertiaRequests" not found` | Wrong namespace in v2.0 | Change to `Inertia\Middleware` | `HandleInertiaRequests.php` | ✅ Fixed |
| P2 | `Access to script blocked by CORS policy` | Missing localhost:80 in CORS | Add to cors.origin array | `vite.config.js` | ✅ Fixed |
| P3 | Page shows `@routes/web.php` | @routes without Ziggy | Remove @routes directive | `app.blade.php` | ✅ Fixed |
| P4 | `Failed to resolve import "@inertiajs/react"` | Package not installed | Run npm install | `package.json`, `node_modules/` | ✅ Fixed |
| P5 | `Unexpected token '<'` | JSX in .js file | Rename to .jsx | `app.jsx`, `vite.config.js`, `app.blade.php` | ✅ Fixed |
| P6 | `can't detect preamble` | Missing @viteReactRefresh | Add directive + fix plugin order | `app.blade.php`, `vite.config.js`, JSX files | ✅ Fixed |

---

## 📦 Package Dependency Tree

```
Project_ShopKanokpol
│
├─ Backend (Composer)
│   └─ inertiajs/inertia-laravel@2.0.11
│       └─ Requires: Laravel ^12.0
│
└─ Frontend (NPM)
    ├─ @inertiajs/react@1.0.12
    │   └─ Requires: react@^18.0.0
    │
    ├─ react@18.2.0
    │   └─ Core React library
    │
    ├─ react-dom@18.2.0
    │   └─ React DOM renderer
    │
    └─ @vitejs/plugin-react@4.2.1 (dev)
        ├─ Provides: JSX compilation
        ├─ Provides: Fast Refresh
        └─ Requires: vite@^5.0.0
```

---

## 🛠️ Configuration Map

### vite.config.js Structure
```javascript
{
  plugins: [
    react({ jsxRuntime: 'automatic' }),  // ← ต้องอยู่ก่อน laravel()
    laravel({ input: [...] }),
    tailwindcss()
  ],
  server: {
    cors: { origin: [...] },  // ← ต้องมี localhost:80
    hmr: { host: "..." }
  }
}
```

### app.blade.php Structure
```blade
<head>
  @viteReactRefresh        ← ต้องมี (สำหรับ Fast Refresh)
  @vite([...])              ← ต้องมี (สำหรับ assets)
  @inertiaHead             ← ต้องมี (สำหรับ Inertia)
</head>
<body>
  @inertia                 ← ต้องมี (สำหรับ render)
</body>
```

### File Extension Map
```
.js   → JavaScript (no JSX)
.jsx  → JavaScript + JSX (needs React plugin)
.ts   → TypeScript
.tsx  → TypeScript + JSX
```

---

## ⚙️ Plugin Execution Order

```
Vite Start
  ↓
1. react() plugin
   ├─ Transform JSX → JavaScript
   ├─ Inject React Refresh runtime
   └─ Enable Fast Refresh
  ↓
2. laravel() plugin
   ├─ Process Laravel assets
   ├─ Handle @vite directive
   └─ Inject @viteReactRefresh
  ↓
3. tailwindcss() plugin
   └─ Process Tailwind CSS
  ↓
Output: Compiled assets
```

**สำคัญ:** React plugin ต้องอยู่ก่อน Laravel plugin เพื่อให้ preamble script ถูก inject ก่อน

---

## 🔗 File Dependency Chain

```
app.blade.php
  └─ @vite(['resources/js/app.jsx'])
      └─ app.jsx
          ├─ import './bootstrap'
          ├─ import '../css/app.css'
          ├─ import React
          ├─ import { createInertiaApp }
          └─ resolvePageComponent('./Pages/${name}.jsx')
              └─ Pages/Welcome.jsx
                  ├─ import React
                  ├─ import { Head, Link }
                  └─ import AppLayout
                      └─ Layouts/AppLayout.jsx
                          ├─ import React
                          ├─ import { useState }
                          └─ import { Head, Link, usePage, router }
```

---

## 🎯 Critical Success Factors

### ✅ ต้องมี (Required)
1. `@viteReactRefresh` directive ใน Blade template
2. React plugin อยู่ก่อน Laravel plugin ใน vite.config.js
3. ไฟล์ JSX ต้องมี extension `.jsx` (ไม่ใช่ `.js`)
4. React import ในไฟล์ JSX ที่ใช้ JSX syntax
5. `jsxRuntime: 'automatic'` ใน React plugin config
6. CORS origins ต้องมี localhost:80 (ถ้าใช้พอร์ต 80)

### ⚠️ ควรมี (Recommended)
1. React import ในทุกไฟล์ JSX (แม้ใช้ automatic runtime)
2. Hard refresh browser หลังแก้ไข config
3. Restart Vite server หลังแก้ไข vite.config.js

---

## 📋 Checklist การตรวจสอบ

### Backend
- [ ] `inertiajs/inertia-laravel` ติดตั้งแล้ว
- [ ] `HandleInertiaRequests` middleware สร้างแล้ว
- [ ] Middleware ถูกเพิ่มใน `bootstrap/app.php` แล้ว
- [ ] `app.blade.php` มี `@viteReactRefresh`, `@vite`, `@inertiaHead`, `@inertia`

### Frontend
- [ ] `@inertiajs/react` ติดตั้งแล้ว
- [ ] `@vitejs/plugin-react` ติดตั้งแล้ว
- [ ] `app.jsx` มี React import
- [ ] ไฟล์ JSX ทั้งหมดมี React import
- [ ] `vite.config.js` มี React plugin อยู่ก่อน Laravel plugin
- [ ] `vite.config.js` ตั้งค่า `jsxRuntime: 'automatic'`
- [ ] CORS config มี localhost:80

### Testing
- [ ] Vite server รันอยู่ (`npm run dev`)
- [ ] Laravel server รันอยู่ (`php artisan serve`)
- [ ] เปิด `/welcome` ไม่มี error
- [ ] Console ไม่มี error
- [ ] Fast Refresh ทำงาน (แก้ไขไฟล์ JSX แล้วหน้าเว็บอัพเดทอัตโนมัติ)
