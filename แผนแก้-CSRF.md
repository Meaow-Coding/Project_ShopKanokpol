# 📋 CSRF Token Fix - Mapping เปรียบเทียบโค้ดเดิม vs โค้ดใหม่

## 🎯 สรุปการแก้ไข

แก้ไขปัญหา **CSRF token mismatch** ในไฟล์ `resources/js/Pages/Admin/FrmEditor.jsx` โดยปรับปรุงการดึงและส่ง CSRF token ให้ครอบคลุมและถูกต้องมากขึ้น

---

## 📊 Mapping เปรียบเทียบ

### 1️⃣ **การดึง CSRF Token**

#### ❌ **โค้ดเดิม (มีปัญหา)**
```javascript
const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';
console.log('[DEBUG] CSRF Token:', csrfToken ? 'Found' : 'Not found');
```

**ปัญหา:**
- ดึงจาก meta tag เท่านั้น
- ถ้า meta tag ไม่มีหรือหมดอายุ → token จะเป็น empty string
- ไม่มี fallback mechanism

#### ✅ **โค้ดใหม่ (แก้ไขแล้ว)**
```javascript
// ดึง CSRF token จาก meta tag หรือ cookie
const getCsrfToken = () => {
    // ลองดึงจาก meta tag ก่อน (วิธีหลัก)
    const metaToken = document.querySelector('meta[name="csrf-token"]')?.content;
    if (metaToken) return metaToken;
    
    // ถ้าไม่มี ลองดึงจาก cookie (Laravel ใช้ XSRF-TOKEN)
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'XSRF-TOKEN') {
            return decodeURIComponent(value);
        }
    }
    
    return '';
};

const csrfToken = getCsrfToken();
console.log('[DEBUG] CSRF Token:', csrfToken ? 'Found' : 'Not found');

if (!csrfToken) {
    alert('ไม่พบ CSRF token กรุณา refresh หน้าเว็บและลองอีกครั้ง');
    return;
}
```

**การปรับปรุง:**
- ✅ มี fallback mechanism (meta tag → cookie)
- ✅ ตรวจสอบ token ก่อนใช้งาน
- ✅ แจ้งเตือนผู้ใช้ถ้าไม่พบ token

---

### 2️⃣ **การส่ง CSRF Token ใน Request**

#### ❌ **โค้ดเดิม (มีปัญหา)**
```javascript
const response = await fetch('/admin/frm-editor/parse', {
    method: 'POST',
    headers: {
        'X-CSRF-TOKEN': csrfToken,
        'Accept': 'application/json',
    },
    body: formData,
});
```

**ปัญหา:**
- ส่งแค่ `X-CSRF-TOKEN` header เท่านั้น
- ไม่ส่งใน FormData
- ไม่มี `credentials: 'same-origin'` → cookies ไม่ถูกส่งไป
- Laravel อาจตรวจสอบจากหลายแหล่ง แต่เราไม่ได้ส่งครบ

#### ✅ **โค้ดใหม่ (แก้ไขแล้ว)**
```javascript
// เพิ่ม CSRF token ใน FormData ด้วย (Laravel อาจตรวจสอบจาก FormData หรือ header)
formData.append('_token', csrfToken);

const response = await fetch('/admin/frm-editor/parse', {
    method: 'POST',
    headers: {
        'X-CSRF-TOKEN': csrfToken,
        'X-XSRF-TOKEN': csrfToken, // Laravel รองรับทั้งสอง header
        'Accept': 'application/json',
        // ไม่ต้องตั้ง Content-Type เพราะ browser จะตั้งให้อัตโนมัติเมื่อใช้ FormData
    },
    credentials: 'same-origin', // ส่ง cookies รวมถึง session cookie (สำคัญสำหรับ CSRF)
    body: formData,
});
```

**การปรับปรุง:**
- ✅ ส่ง CSRF token หลายวิธี:
  - `X-CSRF-TOKEN` header
  - `X-XSRF-TOKEN` header (Laravel รองรับ)
  - `_token` ใน FormData
- ✅ เพิ่ม `credentials: 'same-origin'` → ส่ง cookies (รวม session cookie)
- ✅ ไม่ตั้ง Content-Type → ให้ browser ตั้งอัตโนมัติ (สำคัญสำหรับ FormData)

---

### 3️⃣ **การจัดการ Error 419 (CSRF Token Mismatch)**

#### ❌ **โค้ดเดิม (มีปัญหา)**
```javascript
if (response.status === 419) {
    alert('CSRF token หมดอายุ กรุณา refresh หน้าเว็บและลองอีกครั้ง');
}
```

**ปัญหา:**
- แค่แจ้งเตือน
- ผู้ใช้ต้อง refresh เอง
- ไม่มีวิธีแก้ไขอัตโนมัติ

#### ✅ **โค้ดใหม่ (แก้ไขแล้ว)**
```javascript
if (response.status === 419) {
    // CSRF token mismatch - ลอง refresh หน้าเว็บเพื่อดึง CSRF token ใหม่
    const shouldRefresh = confirm('CSRF token หมดอายุ ต้องการ refresh หน้าเว็บเพื่อดึง token ใหม่หรือไม่?');
    if (shouldRefresh) {
        window.location.reload();
    }
    return;
}
```

**การปรับปรุง:**
- ✅ แสดง confirm dialog
- ✅ ให้ผู้ใช้เลือก refresh อัตโนมัติ
- ✅ UX ดีขึ้น

---

## 📈 ตารางเปรียบเทียบสรุป

| หัวข้อ | โค้ดเดิม | โค้ดใหม่ | ผลลัพธ์ |
|--------|----------|----------|---------|
| **ดึง CSRF Token** | Meta tag เท่านั้น | Meta tag + Cookie (fallback) | ✅ รองรับหลายกรณี |
| **ตรวจสอบ Token** | ไม่ตรวจสอบ | ตรวจสอบก่อนใช้ | ✅ ป้องกัน error |
| **ส่งใน Header** | `X-CSRF-TOKEN` เท่านั้น | `X-CSRF-TOKEN` + `X-XSRF-TOKEN` | ✅ รองรับหลายรูปแบบ |
| **ส่งใน FormData** | ไม่ส่ง | ส่งเป็น `_token` | ✅ Laravel ตรวจสอบได้ |
| **Credentials** | ไม่มี | `same-origin` | ✅ ส่ง cookies |
| **Error Handling** | แค่ alert | Confirm + Auto refresh | ✅ UX ดีขึ้น |

---

## 🔍 ทำไมต้องแก้ไข?

### ปัญหาที่พบ:
1. **CSRF token mismatch** → Laravel reject request
2. **Session cookie ไม่ถูกส่ง** → Laravel ไม่สามารถตรวจสอบ session ได้
3. **Token หมดอายุ** → ไม่มี fallback mechanism

### วิธีแก้ไข:
1. ✅ ดึง token จากหลายแหล่ง (meta tag + cookie)
2. ✅ ส่ง token หลายวิธี (header + FormData)
3. ✅ ส่ง cookies ด้วย `credentials: 'same-origin'`
4. ✅ จัดการ error 419 ให้ดีขึ้น

---

## 🎓 สรุป

### ขั้นตอนการทำงาน (โค้ดใหม่):

```
1. สร้าง FormData
   └─> formData.append('file', file)

2. ดึง CSRF Token
   ├─> ลองจาก meta tag ก่อน
   └─> ถ้าไม่มี → ลองจาก cookie (XSRF-TOKEN)
   └─> ถ้ายังไม่มี → แจ้งเตือนผู้ใช้

3. เพิ่ม Token ใน FormData
   └─> formData.append('_token', csrfToken)

4. ส่ง Request
   ├─> Headers:
   │   ├─> X-CSRF-TOKEN: csrfToken
   │   ├─> X-XSRF-TOKEN: csrfToken
   │   └─> Accept: application/json
   ├─> Credentials: same-origin (ส่ง cookies)
   └─> Body: formData

5. จัดการ Response
   ├─> ถ้า 419 → Confirm refresh
   ├─> ถ้า 401/403 → แจ้งให้ login
   └─> ถ้า success → ประมวลผลข้อมูล
```

---

## ✅ ผลลัพธ์

- ✅ **แก้ปัญหา CSRF token mismatch**
- ✅ **รองรับหลายกรณี** (meta tag, cookie)
- ✅ **ส่ง token ครบถ้วน** (header + FormData)
- ✅ **UX ดีขึ้น** (error handling ที่ดีกว่า)

---

**วันที่แก้ไข:** 2024  
**ไฟล์ที่แก้ไข:** `resources/js/Pages/Admin/FrmEditor.jsx`  
**บรรทัด:** 80-148
