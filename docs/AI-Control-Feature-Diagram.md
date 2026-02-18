# Diagram Logic – ฟีเจอร์ AI Control (จัดการ Prompt สำหรับ Document Scan)

ไฟล์นี้ใช้อธิบาย logic การทำงานของฟีเจอร์ AI Control ทั้งฝั่ง Frontend และ Backend

---

## 1. โฟลว์ภาพรวม (High-level)

```mermaid
flowchart TB
    subgraph User["ผู้ใช้ (Admin)"]
        A[เปิดหน้า AI Control]
        B[แก้ไข Prompt]
        C[อัปโหลดรูป + ทดสอบ]
    end

    subgraph Frontend["Frontend (AiControl.jsx)"]
        A --> F1[โหลด currentPrompt, defaultPrompt]
        F1 --> F2[แสดง Textarea + ปุ่ม บันทึก/รีเซ็ต]
        B --> F3[บันทึก Prompt]
        B --> F4[รีเซ็ตเป็นค่าเริ่มต้น]
        C --> F5[ส่ง prompt + รูป → test-prompt]
        F5 --> F6[รับ JSON จาก AI]
        F6 --> F7[Parse JSON]
        F7 --> F8[จับคู่สินค้า: Pre-filter + AI match]
        F8 --> F9[แสดงผล JSON + ตารางจับคู่]
    end

    subgraph Backend["Backend (AiControlController)"]
        F3 --> B1[save-prompt → เก็บไฟล์ ai/document-scan-prompt.txt]
        F4 --> B2[reset-prompt → ลบไฟล์ / คืน default]
        F5 --> B3[test-prompt → Gemini API]
        F8 --> B4[match-product → MatchingPromptService]
    end

    subgraph External["ภายนอก"]
        B3 --> G[Gemini API]
    end
```

---

## 2. โหลดหน้าและจัดการ Prompt (Save / Reset)

```mermaid
sequenceDiagram
    participant U as ผู้ใช้
    participant F as Frontend (AiControl)
    participant R as Route / Controller
    participant S as Storage (local)

    U->>F: เข้า /admin/ai-control
    F->>R: GET /admin/ai-control
    R->>S: มีไฟล์ ai/document-scan-prompt.txt?
    alt มีไฟล์
        S-->>R: อ่านเนื้อหา
    else ไม่มี
        R->>R: getDefaultPrompt()
    end
    R-->>F: currentPrompt, defaultPrompt
    F->>F: setPrompt(currentPrompt)

    Note over U,F: กรณี "บันทึก Prompt"
    U->>F: กด บันทึก Prompt
    F->>R: POST save-prompt (prompt)
    R->>R: validate prompt
    R->>S: put(ai/document-scan-prompt.txt, prompt)
    S-->>R: ok
    R-->>F: success
    F->>U: แสดงข้อความสำเร็จ

    Note over U,F: กรณี "รีเซ็ตเป็นค่าเริ่มต้น"
    U->>F: กด รีเซ็ต (ยืนยัน)
    F->>R: POST reset-prompt
    R->>S: ลบไฟล์ (ถ้ามี)
    R->>R: getDefaultPrompt()
    R-->>F: success, prompt (ค่า default)
    F->>F: setPrompt(data.prompt)
    F->>U: แสดงข้อความสำเร็จ
```

---

## 3. ทดสอบ Prompt (อัปโหลดรูป → AI → JSON → จับคู่สินค้า)

```mermaid
flowchart LR
    subgraph Input["Input"]
        P[Prompt ใน Textarea]
        I[รูปภาพที่อัปโหลด]
    end

    subgraph Test["ทดสอบ Prompt"]
        P --> T1[POST /admin/ai-control/test-prompt]
        I --> T1
        T1 --> T2[Backend: แปลงรูปเป็น base64]
        T2 --> T3[GeminiService.sendCustomPrompt]
        T3 --> T4[Gemini API]
        T4 --> T5[JSON string response]
        T5 --> T6[ส่งกลับ Frontend]
    end

    subgraph Parse["Frontend ประมวลผล"]
        T6 --> P1[ลบ markdown code block ถ้ามี]
        P1 --> P2[JSON.parse]
        P2 --> P3[ได้ jsonData.items]
    end

    subgraph Match["จับคู่สินค้า (แต่ละ item)"]
        P3 --> M1[preFilterProducts: name, unit จาก allProducts]
        M1 --> M2{จำนวน candidate?}
        M2 -->|0| M0[ข้าม item]
        M2 -->|1| M3[ใช้สินค้าเดียวเลย, confidence 100%]
        M2 -->|2+| M4[POST match-product: scanned_item + filtered_products]
        M4 --> M5[MatchingPromptService.matchProductsWithAI]
        M5 --> M6[ได้ matched_item]
        M3 --> M7[รวม allMatched]
        M6 --> M7
        M7 --> M8[แสดงตาราง + JSON]
    end
```

---

## 4. Logic จับคู่สินค้าต่อ 1 รายการ (Pre-filter + AI)

```mermaid
flowchart TB
    A[รายการจาก JSON: name, unit, quantity] --> B[โหลด allProducts จาก /api/products/all]
    B --> C[preFilterProducts(name, unit, allProducts, 10)]
    C --> D{จำนวน candidate?}

    D -->|0| E[ข้ามรายการนี้]
    D -->|1| F[ใช้ product เดียว ไม่เรียก AI]
    D -->|2 ขึ้นไป| G[POST /admin/ai-control/match-product]

    F --> H[เพิ่มเข้า allMatched: product_id, quantity, price, confidence 100%]
    G --> I[Backend: MatchingPromptService.matchProductsWithAI]
    I --> J[ได้ matched_item: product_id, confidence, matching_reason]
    J --> K[เพิ่มเข้า allMatched]
    H --> L[แสดงตารางผลการจับคู่]
    K --> L
    E --> M[รายการถัดไป]
    L --> M
```

---

## 5. โครงสร้างไฟล์และ API ที่เกี่ยวข้อง

| หน้าที่ | ไฟล์ / Route | คำอธิบายสั้น |
|--------|----------------|--------------|
| หน้า UI | `resources/js/Pages/Admin/AiControl.jsx` | แก้ไข prompt, บันทึก, รีเซ็ต, อัปโหลดรูปทดสอบ, แสดง JSON + ตารางจับคู่ |
| Controller | `app/Http/Controllers/AiControlController.php` | index, savePrompt, resetPrompt, testPrompt, matchProduct |
| เก็บ Prompt | `storage/app/ai/document-scan-prompt.txt` | ข้อความ prompt ที่บันทึก (ถ้าไม่มี = ใช้ default ในโค้ด) |
| บริการ AI | `App\Services\GeminiService` | ส่ง prompt + รูปไป Gemini |
| จับคู่สินค้า | `App\Services\MatchingPromptService` | รับ scanned_item + filtered_products ส่ง AI หา product ที่ตรง |

---

## 6. สรุป flow การใช้ Prompt ในระบบ

- **ในหน้า AI Control:** ผู้ใช้แก้ prompt แล้วบันทึก → เก็บใน `ai/document-scan-prompt.txt`  
  เวลาทดสอบส่ง prompt จาก textarea + รูปไป `test-prompt` โดยตรง (ไม่จำเป็นต้องเป็นค่าที่บันทึกแล้ว)
- **ใน Document Scan จริง:** flow การแสกนเอกสารจะดึง prompt ที่บันทึกไว้ (จาก `getCurrentPrompt()` หรือไฟล์เดียวกัน) ไปใช้กับ Gemini เมื่อแสกน — ส่วนนี้อยู่ใน `DocumentScanController` / flow แสกนจริง ไม่ได้อยู่ในไดอะแกรมนี้

---

*สร้างเมื่อ: 2025 — ใช้ Mermaid แสดงใน GitHub / VS Code (Mermaid extension) หรือ [mermaid.live](https://mermaid.live)*
