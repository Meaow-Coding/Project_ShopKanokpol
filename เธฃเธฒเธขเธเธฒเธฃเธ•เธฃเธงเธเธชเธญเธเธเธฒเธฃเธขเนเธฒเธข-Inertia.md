# Checklist การแปลงเป็น SPA ด้วย Inertia.js

## ✅ ขั้นตอนที่ 1: ติดตั้งและตั้งค่า (เสร็จแล้ว)
- [x] ติดตั้ง `inertiajs/inertia-laravel` v2.0.11 ผ่าน composer ✅
- [x] ติดตั้ง `@inertiajs/react` และ `@inertiajs/progress` ผ่าน npm ✅
- [x] สร้าง `HandleInertiaRequests` middleware ✅
- [x] เพิ่ม middleware ใน `bootstrap/app.php` ✅
- [x] สร้าง root template `resources/views/app.blade.php` ✅
- [x] ตั้งค่า `resources/js/app.js` สำหรับ Inertia ✅
- [x] สร้าง `resources/js/Pages` directory ✅
- [x] สร้าง `resources/js/Layouts` directory ✅
- [x] สร้าง `AppLayout.jsx` component ✅
- [x] สร้าง `Welcome.jsx` page สำหรับทดสอบ ✅
- [x] เพิ่ม route `/welcome` สำหรับทดสอบ ✅

## ✅ ขั้นตอนที่ 2: ทดสอบการตั้งค่า (เสร็จแล้ว)
- [x] รัน `npm run dev` และ `php artisan serve` ✅
- [x] เข้า `/welcome` เพื่อทดสอบว่า Inertia ทำงาน ✅
- [x] ตรวจสอบว่า navigation ทำงาน ✅
- [x] ตรวจสอบว่า login modal ทำงาน ✅
- [x] ตรวจสอบ console ไม่มี errors ✅

## ✅ ขั้นตอนที่ 3: สร้าง React root component และ setup routing (เสร็จแล้ว)
- [x] สร้าง Layout component (`AppLayout.jsx`) ✅
- [x] สร้าง Welcome page (`Welcome.jsx`) ✅
- [x] ทดสอบ routing ระหว่างหน้า ✅ (หน้า /welcome ทำงานได้แล้ว)

## ✅ ขั้นตอนที่ 4: แปลงหน้าเลือกสินค้า (product-select) (เสร็จแล้ว)
- [x] สร้าง `ProductSelect.jsx` page ✅
- [x] ใช้ `ProductSelect` component ที่มีอยู่แล้ว ✅
- [x] ตั้งค่า route ใน `web.php` ✅
- [x] แก้ไข component ให้ใช้ Inertia router ✅
- [ ] ทดสอบการค้นหาสินค้า (ต้องทดสอบ)
- [ ] ทดสอบการเลือกสินค้า (ต้องทดสอบ)
- [ ] ทดสอบการบันทึกออเดอร์ (ต้องทดสอบ)

## ✅ ขั้นตอนที่ 5: แปลงหน้ารายการออเดอร์ (orders) (เสร็จแล้ว)
- [x] สร้าง `Orders/Index.jsx` page ✅
- [x] ใช้ `OrderList` component ที่มีอยู่แล้ว ✅
- [x] ตั้งค่า route ใน `web.php` ✅
- [x] แก้ไข component ให้ใช้ Inertia Link ✅
- [ ] ทดสอบการแสดงรายการออเดอร์ (ต้องทดสอบ)
- [ ] ทดสอบการค้นหาออเดอร์ (ต้องทดสอบ)
- [ ] ทดสอบการกรองตามวันที่ (ต้องทดสอบ)

## ✅ ขั้นตอนที่ 6: แปลงหน้าจัดการสินค้า (products) (เสร็จแล้ว)
- [x] สร้าง `Products/Index.jsx` page ✅
- [x] สร้าง `Products/Create.jsx` page ✅
- [x] สร้าง `Products/Edit.jsx` page ✅
- [x] แปลง ProductController ให้ใช้ Inertia ✅
- [x] ตั้งค่า routes (ใช้ resource routes ที่มีอยู่แล้ว) ✅
- [ ] ทดสอบ CRUD operations (ต้องทดสอบ)
- [ ] ทดสอบการค้นหาสินค้า (ต้องทดสอบ)
- [ ] ทดสอบการ toggle status (ต้องทดสอบ)

## 📋 ขั้นตอนที่ 7: แปลงหน้าแก้ไขออเดอร์ (order-edit)
- [ ] สร้าง `Orders/Edit.jsx` page
- [ ] ใช้ ProductSelect component ร่วมกัน
- [ ] ตั้งค่า route ใน `web.php`
- [ ] ทดสอบการโหลดข้อมูลออเดอร์
- [ ] ทดสอบการแก้ไขออเดอร์
- [ ] ทดสอบการบันทึกการแก้ไข

## 📋 ขั้นตอนที่ 8: แปลงหน้า Document Scan
- [ ] สร้าง `DocumentScan/Index.jsx` page
- [ ] สร้าง `DocumentScan/Result.jsx` page
- [ ] แปลง Blade views เป็น React components
- [ ] ตั้งค่า routes ใน `web.php`
- [ ] ทดสอบการอัพโหลดไฟล์
- [ ] ทดสอบการสแกนเอกสาร

## 📋 ขั้นตอนที่ 9: ตั้งค่า Authentication flow
- [ ] แก้ไข `LoginController` ให้รองรับ Inertia
- [ ] สร้าง `Auth/Login.jsx` page (ถ้าจำเป็น)
- [ ] ทดสอบการ login
- [ ] ทดสอบการ logout
- [ ] ทดสอบ protected routes

## 📋 ขั้นตอนที่ 10: ทดสอบและแก้ไข bugs
- [ ] ทดสอบทุกหน้า
- [ ] ทดสอบ responsive design
- [ ] ทดสอบการทำงานบน mobile
- [ ] แก้ไข bugs ที่พบ
- [ ] Optimize performance
- [ ] ทดสอบ SEO (ถ้าจำเป็น)

## 📝 หมายเหตุ
- ทดสอบทีละขั้นตอนก่อนไปต่อ
- Commit code หลังจากแต่ละขั้นตอนเสร็จ
- ใช้ `npm run dev` และ `php artisan serve` สำหรับ development
