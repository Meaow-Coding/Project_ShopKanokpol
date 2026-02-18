# คู่มือระบบงานปริ้นและ API

เอกสารนี้อธิบาย flow การจัดการ **API ปริ้นบิล** การควบคุม **ปลายทาง (เครื่องที่เชื่อมต่อ)** และสถานะ **งานปริ้น (ดึงแล้ว/รอดึง)** รวมถึงวิธีใช้หน้า Admin และการเรียก API จากเครื่องปริ้น/สคริปต์

---

## สารบัญ

1. [ภาพรวม Flow](#1-ภาพรวม-flow)
2. [ภาพ Flow การทำงาน](#2-ภาพ-flow-การทำงาน) *(ไดอะแกรม)*
3. [การติดตั้งและเตรียมระบบ](#3-การติดตั้งและเตรียมระบบ)
4. [จัดการ API (หน้าเว็บ)](#4-จัดการ-api-หน้าเว็บ)
5. [ปลายทาง (เครื่องที่เชื่อมต่อ)](#5-ปลายทาง-เครื่องที่เชื่อมต่อ)
6. [งานแต่ละงาน และการดึงงาน](#6-งานแต่ละงาน-และการดึงงาน)
7. [API สำหรับเครื่องปริ้น/สคริปต์](#7-api-สำหรับเครื่องปริ้นสคริปต์)
8. [สรุปเส้นทางและ Endpoints](#8-สรุปเส้นทางและ-endpoints)

---

## 1. ภาพรวม Flow

- **API ในระบบ**  
  มีการตั้งค่าเปิด/ปิด API ปริ้นบิล — เมื่อ**ปิด** ปุ่มส่งปริ้นที่หน้าออเดอร์จะ **ไม่สามารถกดได้** (แสดงเป็น "ปริ้นบิล (ปิดอยู่)") และมี tooltip บอกให้ไปเปิดที่ Admin > จัดการ API

- **ปลายทาง (เครื่องที่เชื่อมต่อ)**  
  แสดงรายชื่อเครื่อง (client) ที่ลงทะเบียนจากการเรียก API ดึงงาน  
  - เชื่อมต่อ**ครั้งแรก** → ระบบ**เปิดให้อัตโนมัติ**  
  - ถ้า**ปิดจากเว็บ** → ระบบจะ**ไม่ส่งข้อมูลใดๆ** ไปยังเครื่องนั้น (API จะคืนเฉพาะ `jobs: []`)

- **งานแต่ละงาน**  
  งานปริ้นสามารถ**ดึงซ้ำได้** แต่จะแสดงสถานะ **"ดึงแล้ว"** / **"รอดึง"** และเวลาที่ดึงแล้ว (ดึงเมื่อ) ให้ตรวจดูในหน้า "จัดการ API" ได้

---

## 2. ภาพ Flow การทำงาน

ส่วนนี้เป็นไดอะแกรมช่วยให้เห็นภาพการทำงานทั้งระบบ (เปิดในเครื่องมือที่รองรับ Mermaid เช่น GitHub, VS Code + Mermaid extension, หรือ [mermaid.live](https://mermaid.live))

### 2.1 ภาพรวมว่ามีใครทำอะไร

```mermaid
flowchart LR
    subgraph Web["เว็บ Browser"]
        A[หน้าออเดอร์]
        B[ปุ่มส่งปริ้นบิล]
    end
    subgraph Admin["Admin"]
        C[จัดการ API]
        D[เปิดปิด API]
        E[เปิดปิด ปลายทาง]
        F[ดูรายการงาน]
    end
    subgraph Server["เซิร์ฟเวอร์ Laravel"]
        G[api_settings]
        H[print_clients]
        I[print_jobs]
        J[ไฟล์ txt]
    end
    subgraph Desktop["Desktop เครื่องปริ้น"]
        K[ดึงรายการงาน]
        L[ดึงเนื้อหา txt]
        M[ทำเครื่องหมายดึงแล้ว]
    end
    A --> B
    B --> I
    B --> J
    C --> D
    C --> E
    C --> F
    D --> G
    E --> H
    F --> I
    K --> I
    L --> J
    M --> I
```

### 2.2 Flow: เว็บส่งปริ้นบิล (หน้าออเดอร์ → สร้างงาน + ไฟล์ .txt)

```mermaid
sequenceDiagram
    participant U as ผู้ใช้
    participant Page as หน้าออเดอร์
    participant API as API
    participant DB as DB และไฟล์

    Page->>API: GET print/status
    API->>DB: อ่าน api_settings
    API-->>Page: enabled true หรือ false
    Note over Page: ถ้าปิด ปุ่มจะ disabled

    U->>Page: กดส่งปริ้นบิล
    Page->>API: POST orders/id/print-bill
    API->>DB: สร้าง PrintJob
    API->>DB: เขียน order_id_print.txt
    API-->>Page: success
```

### 2.3 Flow: Desktop UI ดึงงานและไฟล์ .txt

```mermaid
sequenceDiagram
    participant D as Desktop UI
    participant API as API
    participant DB as print_jobs และไฟล์

    D->>API: GET print-jobs/pending + Basic Auth + X-Client-Identifier
    API->>API: ตรวจ user pass
    alt Auth ผิด
        API-->>D: 401
    else Auth ผ่าน
        API->>DB: อ่าน jobs
        API-->>D: รายการ jobs
    end

    loop แต่ละ job
        D->>API: GET print-jobs/id/file + Basic Auth
        API->>DB: อ่านไฟล์ txt
        API-->>D: content เนื้อหา txt
        D->>API: POST print-jobs/id/mark-pulled + Basic Auth
        API->>DB: อัปเดต status ดึงแล้ว
    end
```

### 2.4 Flow: Admin จัดการ API และปลายทาง

```mermaid
flowchart TB
    subgraph AdminPage["หน้า Admin จัดการ API"]
        A1[API ในระบบ]
        A2[ปลายทาง]
        A3[งานที่ส่งมา]
    end
    A1 --> B1[เปิดปิด API ปริ้น]
    B1 --> C1[api_settings]
    C1 --> D1[ปุ่มส่งปริ้นที่หน้าออเดอร์ ตามค่านี้]

    A2 --> B2[รายชื่อเครื่อง]
    B2 --> C2[เปิดปิดแต่ละเครื่อง]
    C2 --> D2[print_clients is_allowed]
    D2 --> E2[ถ้าปิด คืน jobs ว่างตอนดึง]

    A3 --> B3[ตาราง print_jobs]
    B3 --> C3[สถานะ ดึงแล้ว หรือ รอดึง]
```

### 2.5 สรุปเส้นทางตามบทบาท

| บทบาท | ทำอะไร | ใช้ Auth |
|--------|--------|----------|
| **เว็บ (หน้าออเดอร์)** | ตรวจสถานะ API แล้วเปิด/ปิดปุ่มส่งปริ้น<br/>กดส่งปริ้น → สร้าง PrintJob + ไฟล์ .txt | ไม่ใช้ Basic Auth |
| **Desktop / เครื่องปริ้น** | ดึงรายการงาน → ดึงเนื้อหา .txt → ทำเครื่องหมายดึงแล้ว | **HTTP Basic Auth** (user/pass) + X-Client-Identifier |
| **Admin** | เปิด/ปิด API ปริ้น, เปิด/ปิดปลายทาง, ดูงาน | Session ล็อกอินแอดมิน |

---

## 3. การติดตั้งและเตรียมระบบ

### 3.1 รัน Migration

หลัง clone โปรเจกต์และตั้งค่า `.env` (รวมถึง DB) แล้ว ให้รัน:

```bash
php artisan migrate
```

ตารางที่เกี่ยวข้อง:

- **api_settings** — เก็บการตั้งค่า API แต่ละตัว (key, name, is_enabled)
- **print_clients** — เก็บเครื่องที่เชื่อมต่อ (ชื่อ, client_identifier, is_allowed, first_connected_at, last_seen_at)
- **print_jobs** — เก็บงานปริ้น (order_id, bill_type, customer_name, total_amount, status, pulled_at)

### 3.2 ข้อมูลเริ่มต้น (Seeder) และการตั้งชื่อ API

มี migration ใส่ API ปริ้นบิลใน `api_settings` โดยใช้ **คีย์ที่ยาวและเดายาก** (กำหนดใน `config/api.php` และ `.env`):

- **API_PRINT_BILL_KEY** — คีย์ในตาราง api_settings (ค่าเริ่มต้นเช่น `pb_8f3k9m2x7p5q1w6e4r`)
- **PRINT_API_PATH_PREFIX** — path segment นำหน้าทุก endpoint งานปริ้น (ค่าเริ่มต้นเช่น `p9x2k7m4q8w5e1r3t6y`)

URL ของ API งานปริ้นจึงเป็นรูปแบบ `/api/{PRINT_API_PATH_PREFIX}/print/status` เป็นต้น เพื่อให้เดายาก

---

## 4. จัดการ API (หน้าเว็บ)

### 4.1 เข้าหน้าจัดการ API

- จาก **Dashboard แอดมิน** เลือกการ์ด **"จัดการ API"** หรือไปที่  
  **`/admin/api-management`**  
  (ต้องล็อกอินในฐานะแอดมิน)

### 4.2 ส่วน "API ในระบบ"

- แสดงรายการ API แต่ละตัว (Key, ชื่อ, สถานะ เปิด/ปิด)
- มีปุ่ม **เปิด / ปิด** สำหรับสลับสถานะ
- **เมื่อปิด API ปริ้นบิล (print_bill):**
  - ปุ่มส่งปริ้นที่**หน้าออเดอร์**จะ **disabled** และแสดงข้อความ **"ปริ้นบิล (ปิดอยู่)"**
  - แนะนำให้เปิดได้ที่ **Admin > จัดการ API** (มี tooltip บนปุ่ม)

---

## 5. ปลายทาง (เครื่องที่เชื่อมต่อ)

### 5.1 การลงทะเบียนเครื่อง

- เครื่องปริ้นหรือสคริปต์ที่เรียก **`GET /api/{path_prefix}/print-jobs/pending`** (path_prefix ดูจาก `config('api.print_path_prefix')` หรือ `.env` ค่า `PRINT_API_PATH_PREFIX`) พร้อมส่ง **รหัสเครื่อง (Client Identifier)**  
  ครั้งแรกที่ระบบเห็นรหัสนี้ จะ**สร้าง client ใหม่** และตั้ง **เปิดใช้งานอัตโนมัติ (is_allowed = true)**

### 5.2 การปิด/เปิดปลายทาง

- ในหน้า **จัดการ API** ส่วน **"ปลายทาง (เครื่องที่เชื่อมต่อ)"** จะแสดง:
  - ชื่อเครื่อง, รหัส (client_identifier), สถานะ (เปิด/ปิด), วันที่เชื่อมต่อครั้งแรก
  - ปุ่ม **ปิด / เปิด** สำหรับสลับการอนุญาต
- **เมื่อปิดปลายทาง:**
  - เครื่องนั้นยังเรียก API ได้ แต่ระบบจะ **ไม่ส่งรายการงาน** (คืน `jobs: []` และอาจมีข้อความว่า "การเชื่อมต่อถูกปิดจากเว็บ")

---

## 6. งานแต่ละงาน และการดึงงาน

### 6.1 การสร้างงานปริ้น

- เมื่อกด **ส่งปริ้นบิล** ที่หน้าออเดอร์ (และ API ปริ้นบิลเปิดอยู่) ระบบจะ:
  - สร้าง **PrintJob** (order_id, bill_type, customer_name, total_amount, status เริ่มต้น)
  - เขียนไฟล์สำหรับปริ้น (เช่น .txt) ตามที่โปรเจกต์กำหนด
  - อัปเดต OrderItem ตามต้องการ

### 6.2 สถานะงาน: รอดึง / ดึงแล้ว

- **รอดึง** — ยังไม่มีเครื่องใดเรียก mark-pulled สำหรับงานนี้
- **ดึงแล้ว** — มีการเรียก **`POST /api/print-jobs/{id}/mark-pulled`** แล้ว ระบบจะบันทึก `pulled_at` และเปลี่ยน status เป็น `pulled`

### 6.3 การดึงซ้ำ

- งานปริ้น **ดึงซ้ำได้** (API ดึงรายการงานยังคืนงานที่ดึงแล้วได้)
- ในหน้า "จัดการ API" จะแสดงสถานะ **ดึงแล้ว** และคอลัมน์ **ดึงเมื่อ** เพื่อให้แอดมินตรวจสอบได้

---

## 7. API สำหรับเครื่องปริ้น/สคริปต์ (Desktop UI)

ฐาน URL: ใช้ `APP_URL` ของโปรเจกต์ เช่น `https://your-domain.com`  
ทุก endpoint งานปริ้นอยู่ใต้ **`/api/{path_prefix}/...`** โดย `path_prefix` = ค่า `PRINT_API_PATH_PREFIX` ใน `.env` (ค่าเริ่มต้นเช่น `p9x2k7m4q8w5e1r3t6y` — ดูใน `config/api.php`)

### 7.0 ยืนยันตัวตนสำหรับ Desktop UI (HTTP Basic Auth)

Endpoint ที่ **Desktop / เครื่องปริ้น** เรียกใช้ (ดึงรายการงาน, ดึงไฟล์ .txt, ทำเครื่องหมายดึงแล้ว) **ต้องส่ง HTTP Basic Auth** ทุกครั้ง:

- **Username:** กำหนดใน `.env` เป็น `PRINT_DESKTOP_USERNAME` (ค่าเริ่มต้น `admin`)
- **Password:** กำหนดใน `.env` เป็น `PRINT_DESKTOP_PASSWORD` (ค่าเริ่มต้น `kanokpol_471677`)

ตัวอย่างการส่งใน Header:
```
Authorization: Basic YWRtaW46a2Fub2twb2xfNDcxNjc3
```
(ค่า Base64 ของ `admin:kanokpol_471677`)

ถ้าไม่ส่งหรือส่งผิด → คืน **401** และข้อความ "ยืนยันตัวตนไม่สำเร็จ"

**Flow แนะนำสำหรับ Desktop UI ดึง .txt:**
1. ส่ง **GET** `/api/{path_prefix}/print-jobs/pending` พร้อม Basic Auth + Header `X-Client-Identifier: <รหัสเครื่อง>`
2. จากรายการ `jobs` ที่ได้ สำหรับแต่ละงานที่ต้องการปริ้น → ส่ง **GET** `/api/{path_prefix}/print-jobs/{id}/file` (พร้อม Basic Auth) เพื่อดึงเนื้อหาไฟล์ .txt
3. หลังปริ้นหรือประมวลผลเสร็จ → ส่ง **POST** `/api/{path_prefix}/print-jobs/{id}/mark-pulled` (พร้อม Basic Auth)

### 7.1 ตรวจสอบสถานะเปิดใช้ API ปริ้นบิล

ใช้โดย **หน้าเว็บ (หน้าออเดอร์)** เพื่อ enable/disable ปุ่มส่งปริ้น — **ไม่ต้องส่ง Basic Auth**

- **GET** `/api/{path_prefix}/print/status`
- Response:
  - `enabled`: `true` | `false`

### 7.2 ดึงรายการงานปริ้น (pending jobs)

ใช้โดย **Desktop / เครื่องปริ้น** — **ต้องส่ง HTTP Basic Auth**

- **GET** `/api/{path_prefix}/print-jobs/pending`
- **Header:** `Authorization: Basic <base64(username:password)>`
- **Header (แนะนำ):** `X-Client-Identifier: <รหัสเครื่องของคุณ>`
- หรือ **Query:** `?client_identifier=<รหัสเครื่อง>`
- ถ้าไม่ส่งรหัสเครื่อง → คืน 400 ต้องการ X-Client-Identifier หรือ client_identifier
- ถ้าปลายทางถูกปิดจากเว็บ → คืน `success: true` แต่ `jobs: []`
- Query เสริม (ถ้ามี): `from_date`, `to_date` (รูปแบบวันที่) เพื่อกรองตามวันที่สร้างงาน
- Response:
  - `success`: boolean
  - `jobs`: array ของ object แต่ละงาน (id, order_id, bill_type, customer_name, total_amount, status, pulled_at, created_at)
  - `message`: (ถ้ามี) เช่น "การเชื่อมต่อถูกปิดจากเว็บ"

### 7.3 ดึงเนื้อหาไฟล์ .txt ของงาน (สำหรับ Desktop)

ใช้โดย **Desktop** หลังได้รายการงานแล้ว ต้องการเนื้อหาไฟล์ .txt เพื่อนำไปปริ้น — **ต้องส่ง HTTP Basic Auth**

- **GET** `/api/{path_prefix}/print-jobs/{id}/file`
- `{id}` = รหัสงาน (PrintJob id)
- Response:
  - สำเร็จ: `success: true`, `job_id`, `order_id`, `filename`, `content` (เนื้อหาไฟล์ .txt)
  - ไม่พบงาน/ไฟล์: 404, `success: false`, `message`

### 7.4 ทำเครื่องหมายว่าดึงแล้ว

ใช้หลัง Desktop ปริ้นหรือประมวลผลงานแล้ว — **ต้องส่ง HTTP Basic Auth**

- **POST** `/api/{path_prefix}/print-jobs/{id}/mark-pulled`
- `{id}` = รหัสงาน (PrintJob id)
- Response:
  - สำเร็จ: `success: true`, `job`: object งานที่อัปเดต
  - ไม่พบงาน: 404, `success: false`, `message: "ไม่พบงาน"`

### 7.5 ส่งปริ้นบิล (จากหน้าเว็บ)

- **POST** `/api/{path_prefix}/orders/{orderId}/print-bill`
- ใช้จากระบบเว็บ (หลังล็อกอิน) เมื่อกดปุ่มส่งปริ้น — **ไม่ใช้ Basic Auth** (ใช้ session/CSRF ของเว็บ)
- ระบบจะเช็คก่อนว่า API ปริ้นบิลเปิดอยู่หรือไม่; ถ้าปิดจะไม่สร้างงาน

---

## 8. สรุปเส้นทางและ Endpoints

`{P}` = ค่า `PRINT_API_PATH_PREFIX` (ดูใน `.env` หรือ `config/api.php` เช่น `p9x2k7m4q8w5e1r3t6y`)

| วัตถุประสงค์ | Method | URL | Auth | หมายเหตุ |
|-------------|--------|-----|------|----------|
| ตรวจสอบสถานะ API ปริ้น | GET | `/api/{P}/print/status` | — | คืน enabled true/false |
| ดึงรายการงานปริ้น | GET | `/api/{P}/print-jobs/pending` | Basic | ส่ง X-Client-Identifier |
| ดึงเนื้อหา .txt ต่องาน | GET | `/api/{P}/print-jobs/{id}/file` | Basic | คืน content ไฟล์ .txt |
| ทำเครื่องหมายดึงแล้ว | POST | `/api/{P}/print-jobs/{id}/mark-pulled` | Basic | id = PrintJob id |
| ส่งปริ้นบิล (จากเว็บ) | POST | `/api/{P}/orders/{orderId}/print-bill` | — | ใช้เมื่อกดปุ่มที่หน้าออเดอร์ |
| หน้า Admin จัดการ API | GET | `/admin/api-management` | session | เปิด/ปิด API, ปลายทาง, ดูงาน |
| Toggle API | POST | `/admin/api-management/toggle-api` | session | body: `{ "id": <api_settings.id> }` |
| Toggle ปลายทาง | POST | `/admin/api-management/toggle-client` | session | body: `{ "id": <print_clients.id> }` |

---

## หมายเหตุเพิ่มเติม

- **รัน Migration:** หากยังไม่ได้รัน `php artisan migrate` ระบบจะยังไม่มีตาราง api_settings, print_clients, print_jobs — ให้รันเมื่อฐานข้อมูลพร้อม
- **ปุ่มปริ้นที่หน้าออเดอร์:** เมื่อ API ปริ้นบิลปิด ปุ่มจะแสดงเป็น "ปริ้นบิล (ปิดอยู่)" และมี title แนะนำให้ไปเปิดที่ Admin > จัดการ API
- **ชื่อ API ให้เดายาก:** คีย์ใน `api_settings` และ path prefix ของ endpoint ตั้งใน `config/api.php` และ `.env` (`API_PRINT_BILL_KEY`, `PRINT_API_PATH_PREFIX`) — ควรใช้ค่ายาวและไม่ซ้ำกันในแต่ละสภาพแวดล้อม
- **Desktop UI (user/pass):** Endpoint สำหรับดึงงานและไฟล์ .txt ใช้ HTTP Basic Auth ตั้งใน `.env` เป็น `PRINT_DESKTOP_USERNAME` และ `PRINT_DESKTOP_PASSWORD` (ค่าเริ่มต้น admin / kanokpol_471677)
- **ความปลอดภัย:** เส้นทาง `/admin/*` ควรอยู่ภายใต้ middleware เช็คสิทธิ์แอดมิน; API ที่เรียกจากเครื่องปริ้นต้องส่ง Basic Auth ตามด้านบน

---

*อัปเดตล่าสุดตาม flow ระบบงานปริ้น/API ที่วางแผนไว้*
