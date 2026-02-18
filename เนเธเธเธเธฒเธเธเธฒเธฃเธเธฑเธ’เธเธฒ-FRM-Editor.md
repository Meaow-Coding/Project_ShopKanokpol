# 🗺️ FRM Editor Implementation Roadmap

## เป้าหมาย
Refactor FrmEditor จาก monolithic component เป็น modular architecture พร้อม TypeScript, Zustand, และ Undo/Redo

---

## 📊 Overview

```
Phase 0: Foundation ✅ (เสร็จแล้ว)
    ↓
Phase 1: Core Viewing & File Management (2-3 วัน)
    ↓
Phase 2: Selection & Properties Panel (2-3 วัน)
    ↓
Phase 3: Object Manipulation (3-4 วัน)
    ↓
Phase 4: Add & Delete Objects (2 วัน)
    ↓
Phase 5: Copy & Duplicate (2 วัน)
    ↓
Phase 6: Save & Export (2-3 วัน)
    ↓
Phase 7: Layout & View Controls (2 วัน)
    ↓
Phase 8: Advanced Features (4-5 วัน)
    ↓
Phase 9: Polish & Testing (2-3 วัน)
```

**รวมเวลาประมาณ: 21-28 วัน**

---

## Phase 0: Foundation ✅
**สถานะ: เสร็จแล้ว**

### โครงสร้างที่มีอยู่แล้ว
- [x] `types/frm.ts` - TypeScript interfaces
- [x] `store/editorStore.ts` - Zustand store + Undo/Redo (zundo)
- [x] `services/parser.ts` - Parser skeleton
- [x] `components/Toolbar.tsx` - UI toolbar
- [x] `components/Canvas.tsx` - SVG rendering

### ที่ต้องแก้
- [ ] Parser: `extractObjects()` ยังเป็น mock (return `[]`)
- [ ] Parser: `generateFrmFile()` ยังเป็น TODO (return `''`)

---

## Phase 1: Core Viewing & File Management
**เป้าหมาย: เปิดไฟล์ .frm และแสดงผลได้**

### 1.1 Parser Implementation (1 วัน)
**ไฟล์: `services/parser.ts`**

- [ ] Port `extractObjects()` จาก FrmEditor.jsx
  - [ ] Regex สำหรับแยก objects (text, line, compute, rectangle)
  - [ ] Parse attributes แต่ละ type
  - [ ] จัดการ nested parentheses
  - [ ] สร้าง `_uniqueId` สำหรับแต่ละ object
- [ ] Port band name mapping logic
- [ ] เพิ่ม error handling (ไฟล์ผิดรูปแบบ, parse fail)
- [ ] ทดสอบกับไฟล์ .frm จริงอย่างน้อย 3 แบบ

**Dependencies:** ไม่มี  
**Output:** `parseFrmFile()` ใช้งานได้จริง

---

### 1.2 File Open & Display (1 วัน)
**ไฟล์: สร้างใหม่ `components/FileDropzone.tsx`, อัพเดท `Toolbar.tsx`**

#### FileDropzone Component
- [ ] UI สำหรับ drag & drop ไฟล์ .frm
- [ ] ปุ่ม "เปิดไฟล์" (file input)
- [ ] แสดง loading state
- [ ] แสดง error state (ไฟล์ผิดรูปแบบ)
- [ ] เรียก `parseFrmFile()` และส่งผลลัพธ์ไปยัง store
- [ ] Empty state (ยังไม่มีไฟล์)

#### Update Toolbar
- [ ] เพิ่มปุ่ม "เปิดไฟล์" ใน toolbar
- [ ] แสดงชื่อไฟล์ที่เปิดอยู่
- [ ] ปุ่ม "เปลี่ยนไฟล์"

**Dependencies:** 1.1 Parser  
**Output:** เปิดไฟล์ .frm และแสดงผลบน Canvas ได้

---

### 1.3 Canvas Enhancement (0.5 วัน)
**ไฟล์: `components/Canvas.tsx`**

- [ ] แสดง A4 paper background (พื้นหลังขาว + เงา)
- [ ] แสดง center point (optional toggle)
- [ ] แสดง band divider lines (แดง, ฟ้า, dashed)
- [ ] ปรับ zoom transform ให้ถูกต้อง
- [ ] Pan transform (ใช้ร่วมกับ pan state จาก store)

**Dependencies:** 1.2 File Open  
**Output:** Canvas แสดงผลสมบูรณ์

---

### 1.4 Page Integration (0.5 วัน)
**ไฟล์: สร้างใหม่ `pages/Admin/FrmEditorNew.jsx`**

- [ ] สร้าง page component ใหม่
- [ ] ใช้ AppLayout
- [ ] รวม Toolbar + Canvas
- [ ] เพิ่ม route ใหม่ (`/admin/frm-editor-new`)
- [ ] เพิ่มลิงก์ใน navbar (ชั่วคราว - สำหรับทดสอบ)

**Dependencies:** 1.1, 1.2, 1.3  
**Output:** เข้าหน้า FrmEditorNew และใช้งานเบื้องต้นได้

---

## Phase 2: Selection & Properties Panel
**เป้าหมาย: เลือก object และแก้ไขคุณสมบัติได้**

### 2.1 Object Selection (1 วัน)
**ไฟล์: `components/Canvas.tsx`, `store/editorStore.ts`**

#### Canvas
- [x] onClick object → เรียก `selectObject(id)` (มีอยู่แล้ว)
- [ ] แสดง highlight (เส้นสีฟ้ารอบ object ที่เลือก)
- [ ] คลิกพื้นหลัง → ยกเลิกการเลือก
- [ ] Keyboard: Escape → ยกเลิกการเลือก

#### Store
- [x] `selectObject()` มีอยู่แล้ว
- [ ] เพิ่ม `getSelectedObject()` helper

**Dependencies:** Phase 1 เสร็จ  
**Output:** คลิกเลือก object ได้ และแสดง highlight

---

### 2.2 Properties Panel Component (2 วัน)
**ไฟล์: สร้างใหม่ `components/PropertiesPanel.tsx`**

#### Base Structure
- [ ] Panel ด้านซ้าย (fixed position, glass panel style)
- [ ] แสดงเมื่อมี object ที่เลือก
- [ ] ซ่อนเมื่อไม่มี object ที่เลือก

#### Common Properties (ทุก object type)
- [ ] Type (readonly, badge)
- [ ] Name (input)
- [ ] Band (select: header/detail/footer/foreground)
- [ ] Visible (checkbox)

#### Text/Compute Properties
- [ ] Position: X, Y (number inputs)
- [ ] Size: Width, Height (number inputs)
- [ ] Text/Expression (textarea)
- [ ] Font Size (number input)
- [ ] Font Face (text input)
- [ ] Font Weight (number input)
- [ ] Alignment (select: 0=Left, 1=Right, 2=Center)

#### Line Properties
- [ ] Start Point: X1, Y1 (number inputs)
- [ ] End Point: X2, Y2 (number inputs)
- [ ] Pen Width (number input)
- [ ] Line Sync Settings (checkboxes: Sync Axis, Sync Length)

#### Rectangle Properties
- [ ] Position: X, Y
- [ ] Size: Width, Height
- [ ] Pen Width (number input)
- [ ] Pen Color (number input หรือ color picker)
- [ ] Brush Color (number input หรือ color picker)
- [ ] Brush Hatch (number input)

#### Actions
- [ ] ปุ่ม "บันทึก" (Save) → เรียก `updateObject()`
- [ ] ปุ่ม "รีเซ็ต" (Reset) → คืนค่าเดิม
- [ ] ปุ่ม "ปิด" (Close) → ยกเลิกการเลือก

**Dependencies:** 2.1 Selection  
**Output:** Properties Panel แสดงและแก้ไขค่า object ได้

---

### 2.3 Update Object Logic (0.5 วัน)
**ไฟล์: `store/editorStore.ts`**

- [x] `updateObject()` มีอยู่แล้ว
- [ ] ทดสอบ update ทุก property
- [ ] ทดสอบ undo/redo หลัง update
- [ ] Validate input (เช่น fontSize > 0, width > 0)

**Dependencies:** 2.2 Properties Panel  
**Output:** แก้ไข object แล้ว Canvas อัพเดททันที

---

## Phase 3: Object Manipulation
**เป้าหมาย: ลากย้าย, ย่อขยาย object ได้**

### 3.1 Drag Objects (2 วัน)
**ไฟล์: `components/Canvas.tsx`, สร้าง `hooks/useDrag.ts`**

#### useDrag Hook
- [ ] `onMouseDown` บน object → เริ่ม drag
- [ ] `onMouseMove` (document) → คำนวณ delta, อัพเดทตำแหน่ง
- [ ] `onMouseUp` (document) → หยุด drag, เรียก `updateObject()`
- [ ] คำนวณ zoom factor (ปรับ delta ตาม zoom)
- [ ] ป้องกันการ drag เมื่อเปิด pan mode

#### Canvas Integration
- [ ] เพิ่ม cursor "move" เมื่อ hover object
- [ ] แสดง ghost/preview ระหว่าง drag (optional)
- [ ] อัพเดท Properties Panel real-time ระหว่าง drag

**Dependencies:** 2.1 Selection  
**Output:** ลาก object เพื่อย้ายตำแหน่งได้

---

### 3.2 Resize Handles (Text/Compute/Rectangle) (1.5 วัน)
**ไฟล์: `components/Canvas.tsx`, สร้าง `components/ResizeHandles.tsx`**

#### ResizeHandles Component
- [ ] แสดง 8 handles มุม (N, NE, E, SE, S, SW, W, NW)
- [ ] Handle size: 8x8 px, สีฟ้า
- [ ] แสดงเมื่อ object ถูกเลือก (เฉพาะ text/compute/rectangle)

#### Resize Logic (useDrag variant)
- [ ] `onMouseDown` บน handle → เริ่ม resize
- [ ] คำนวณ width/height ใหม่ตาม handle ที่ลาก
- [ ] อัพเดท x, y (สำหรับ handle ฝั่งซ้าย/บน)
- [ ] ป้องกัน negative size
- [ ] `onMouseUp` → บันทึก

**Dependencies:** 3.1 Drag  
**Output:** ย่อ/ขยาย text, compute, rectangle ได้

---

### 3.3 Line Handles (0.5 วัน)
**ไฟล์: `components/Canvas.tsx`**

#### Line Endpoints
- [ ] แสดง 2 handles (start, end) เมื่อเลือก line
- [ ] Handle size: 10x10 px, สีฟ้า
- [ ] ลาก start handle → อัพเดท x1, y1
- [ ] ลาก end handle → อัพเดท x2, y2
- [ ] ถ้า Sync Axis เปิด → ล็อกแกน (horizontal: y1=y2, vertical: x1=x2)
- [ ] ถ้า Sync Length เปิด → ปรับอีกปลายให้ความยาวคงที่

**Dependencies:** 3.1 Drag  
**Output:** ปรับจุดเริ่ม-สิ้นสุด line ได้

---

## Phase 4: Add & Delete Objects
**เป้าหมาย: เพิ่ม/ลบ object ได้**

### 4.1 Delete Object (0.5 วัน)
**ไฟล์: `components/Toolbar.tsx`, `store/editorStore.ts`**

#### Toolbar
- [x] ปุ่ม "ลบ" มีอยู่แล้ว
- [ ] Disable เมื่อไม่มี object ที่เลือก
- [ ] คำนวณ `hasSelection` จาก `selectedIds.length > 0`

#### Store
- [x] `deleteSelected()` มีอยู่แล้ว
- [ ] ทดสอบ undo/redo หลังลบ

#### Keyboard Shortcut
- [ ] Delete key → ลบ object ที่เลือก

**Dependencies:** 2.1 Selection  
**Output:** ลบ object ได้

---

### 4.2 Add Object Menu (1.5 วัน)
**ไฟล์: `components/Toolbar.tsx`, `components/AddObjectMenu.tsx`**

#### AddObjectMenu Component
- [ ] Dropdown menu (แสดงเมื่อคลิกปุ่ม "เพิ่ม")
- [ ] 4 ตัวเลือก: Text, Line, Compute, Rectangle
- [ ] แต่ละตัวเลือกมี icon + label
- [ ] Dropdown เลือก band (header/detail/footer/foreground)

#### Toolbar Integration
- [x] ปุ่ม "เพิ่ม" มีอยู่แล้ว
- [ ] เปิด/ปิด dropdown
- [ ] คลิกนอก dropdown → ปิด

#### Store
- [x] `addObject()` มีอยู่แล้ว
- [ ] สร้าง object ใหม่พร้อม default values
- [ ] เพิ่ม `_uniqueId`
- [ ] เลือก object ใหม่ทันที (auto-select)

**Dependencies:** 4.1 Delete  
**Output:** เพิ่ม object ได้ และเลือกทันที

---

## Phase 5: Copy & Duplicate
**เป้าหมาย: คัดลอก object ได้**

### 5.1 Duplicate Object (1 วัน)
**ไฟล์: `components/Toolbar.tsx`, `store/editorStore.ts`**

#### Store
- [ ] `duplicateObject(id)` function ใหม่
- [ ] Clone object + offset ตำแหน่ง (+100 units)
- [ ] สร้าง `_uniqueId` ใหม่
- [ ] เลือก object ใหม่

#### Toolbar
- [x] ปุ่ม "คัดลอก" มีอยู่แล้ว
- [ ] Rename เป็น "ทำซ้ำ" (Duplicate)
- [ ] Disable เมื่อไม่มี object ที่เลือก
- [ ] คลิก → เรียก `duplicateObject()`

**Dependencies:** 4.2 Add Object  
**Output:** คัดลอก object ในฟอร์มเดียวกันได้

---

### 5.2 Copy FRM Code (1 วัน)
**ไฟล์: สร้างใหม่ `services/generator.ts`, `components/CopyCodeModal.tsx`**

#### Generator Service
- [ ] `objectToFrmCode(obj)` - แปลง object → FRM code string
- [ ] จัดการ text, line, compute, rectangle
- [ ] Format ให้ถูกต้องตามโปรแกรมเดิม
- [ ] Math.round() พิกัดก่อน export

#### CopyCodeModal Component
- [ ] Modal แสดง FRM code (textarea, readonly)
- [ ] ปุ่ม "คัดลอก" (copy to clipboard)
- [ ] แสดงแจ้งเตือน "คัดลอกสำเร็จ"
- [ ] ปุ่ม "ปิด"

#### Toolbar
- [ ] เพิ่มเมนู "Convert" (dropdown)
- [ ] ตัวเลือก "แปลง Object เป็น Code"
- [ ] คลิก → เปิด CopyCodeModal

**Dependencies:** 5.1 Duplicate  
**Output:** แปลง object เป็น FRM code และคัดลอกได้

---

## Phase 6: Save & Export
**เป้าหมาย: บันทึกและดาวน์โหลดไฟล์ .frm ได้**

### 6.1 Generate FRM File (2 วัน)
**ไฟล์: `services/parser.ts` (อัพเดท `generateFrmFile()`)**

#### Generator Implementation
- [ ] Port logic จาก FrmEditor.jsx `generateFrmFile()`
- [ ] สร้าง metadata section
- [ ] สร้าง band definitions (header, detail, footer, foreground)
- [ ] Loop objects ใน band และสร้าง code
- [ ] จัดการ Conditional Attributes (ถ้ามี)
- [ ] Format: newlines, indentation ให้ถูกต้อง
- [ ] Math.round() ทุกพิกัดก่อน export

#### Testing
- [ ] ทดสอบ generate → parse → compare กับ original
- [ ] ทดสอบกับไฟล์ .frm อย่างน้อย 3 แบบ
- [ ] ทดสอบ import กลับเข้าโปรแกรมเดิม (SeniorSoft)

**Dependencies:** 5.2 Copy FRM Code  
**Output:** `generateFrmFile()` ใช้งานได้จริง

---

### 6.2 Save As & Download (1 วัน)
**ไฟล์: สร้างใหม่ `components/SaveAsModal.tsx`, `components/Toolbar.tsx`**

#### SaveAsModal Component
- [ ] Input: ชื่อไฟล์ (fileName)
- [ ] Input: ชื่อภาษาไทย (langth)
- [ ] Input: ชื่อภาษาอังกฤษ (langen)
- [ ] Textarea: คอมเมนต์ (comment)
- [ ] ปุ่ม "ดาวน์โหลด" → download as .frm file
- [ ] ปุ่ม "บันทึกลงฐานข้อมูล" → POST to Laravel API (optional)
- [ ] ปุ่ม "ยกเลิก"

#### Toolbar
- [ ] เพิ่มปุ่ม "ไฟล์" dropdown
- [ ] ตัวเลือก: "บันทึกเป็น" (Save As)
- [ ] คลิก → เปิด SaveAsModal

#### Download Logic
- [ ] เรียก `generateFrmFile(frmData)`
- [ ] สร้าง Blob + download link
- [ ] ตั้งชื่อไฟล์: `${fileName}.frm`

**Dependencies:** 6.1 Generate FRM  
**Output:** บันทึกและดาวน์โหลดไฟล์ .frm ได้

---

## Phase 7: Layout & View Controls
**เป้าหมาย: ปรับ zoom, layout, visibility ได้**

### 7.1 Zoom Controls (0.5 วัน)
**ไฟล์: `components/Toolbar.tsx`, `store/editorStore.ts`**

#### Store
- [x] `zoom` state มีอยู่แล้ว
- [x] `setZoom()` มีอยู่แล้ว

#### Toolbar
- [ ] Dropdown "Zoom"
- [ ] ตัวเลือก: 50%, 75%, 100%, 125%, 150%, 175%, 200%
- [ ] แสดงค่า zoom ปัจจุบัน
- [ ] คลิก → เรียก `setZoom()`

#### Keyboard Shortcut (optional)
- [ ] Ctrl+Wheel → ปรับ zoom

**Dependencies:** Phase 6 เสร็จ  
**Output:** ปรับ zoom ได้

---

### 7.2 Layout Dropdown (1 วัน)
**ไฟล์: `components/Toolbar.tsx`, สร้าง `components/LayoutMenu.tsx`, `store/editorStore.ts`**

#### Store - เพิ่ม state ใหม่
- [ ] `formType` (A4/Half A4/POS 80mm)
- [ ] `fontScale` (0.8-2.0)
- [ ] `textMarginTop` (0-20px)
- [ ] `detailRowHeight` (100-2000 units)
- [ ] `detailRows` (1-50)
- [ ] `showCenterPoint` (boolean)

#### LayoutMenu Component
- [ ] Dropdown ใน toolbar ("เค้าโครง")
- [ ] Form Type selector
- [ ] Font Scale slider
- [ ] Text Margin Top slider
- [ ] Detail Row Height input
- [ ] Detail Rows input
- [ ] Center Point toggle
- [ ] แสดงค่าปัจจุบัน

**Dependencies:** 7.1 Zoom  
**Output:** ปรับ layout settings ได้

---

### 7.3 Visibility Dropdown (0.5 วัน)
**ไฟล์: `components/Toolbar.tsx`, สร้าง `components/VisibilityMenu.tsx`, `store/editorStore.ts`**

#### Store - เพิ่ม state ใหม่
- [ ] `bandVisibility` (4 bands × 4 types = 16 toggles)
- [ ] `layoutVisibility` (outline toggles)

#### VisibilityMenu Component
- [ ] Dropdown ใน toolbar ("มุมมอง")
- [ ] เลือก band (header/detail/footer/foreground)
- [ ] 4 checkboxes: text, line, compute, rectangle
- [ ] Toggle All (แสดง/ซ่อนทั้งหมด)

#### Canvas Integration
- [ ] Filter objects ตาม `bandVisibility` ก่อน render

**Dependencies:** 7.2 Layout  
**Output:** แสดง/ซ่อน objects ตาม type และ band ได้

---

## Phase 8: Advanced Features
**เป้าหมาย: Split View, Convert, Scan, Conditional Attributes**

### 8.1 Split View Mode (2 วัน)
**ไฟล์: อัพเดท `pages/Admin/FrmEditorNew.jsx`, สร้าง `components/SplitViewContainer.tsx`**

#### SplitViewContainer
- [ ] State: `splitMode` (boolean)
- [ ] State: `leftFrmData`, `rightFrmData`
- [ ] State: `dividerPosition` (0-100%)
- [ ] Layout: 2 columns แบบ dynamic (ตาม dividerPosition)
- [ ] Divider bar (ลากได้)
- [ ] แต่ละฝั่งมี Canvas + Toolbar เป็นของตัวเอง

#### Toolbar Toggle
- [ ] ปุ่ม "แบ่งหน้าจอ" (toggle split mode)
- [ ] เมื่อเปิด split → แบ่ง canvas เป็น 2 ฝั่ง
- [ ] เมื่อปิด split → กลับไป single view

#### Copy Across Panes
- [ ] ปุ่ม "คัดลอกไปซ้าย/ขวา" (แสดงเมื่อเลือก object)
- [ ] คัดลอก object จากฝั่งหนึ่งไปอีกฝั่ง
- [ ] อัพเดท `_uniqueId` ใหม่

**Dependencies:** Phase 7 เสร็จ  
**Output:** Split view mode ใช้งานได้

---

### 8.2 Convert Band/Content (1 วัน)
**ไฟล์: อัพเดท `services/generator.ts`, สร้าง `components/ConvertMenu.tsx`**

#### Generator Service - เพิ่ม functions
- [ ] `bandToFrmCode(band, bandName)` - แปลง band definition
- [ ] `contentSectionToFrmCode(frmData)` - แปลง content section (โครงสร้าง)

#### ConvertMenu Component
- [ ] Dropdown ใน toolbar ("แปลง")
- [ ] ตัวเลือก:
  - [ ] "แปลง Object เป็น Code" (มีอยู่แล้ว)
  - [ ] "แปลง Objects ใน Band"
  - [ ] "แปลง Band Definition"
  - [ ] "แปลง Content Section"
- [ ] เปิด CopyCodeModal พร้อม code ที่สร้าง

**Dependencies:** 8.1 Split View  
**Output:** แปลง band/content เป็น FRM code ได้

---

### 8.3 Conditional Attributes (2 วัน)
**ไฟล์: สร้าง `components/ConditionalAttributesPanel.tsx`, `components/ConditionalAttributeModal.tsx`**

#### ConditionalAttributesPanel (ใน Properties Panel)
- [ ] Section: "Conditional Attributes"
- [ ] แสดงรายการ attributes ที่มีอยู่
- [ ] ปุ่ม "+" เพิ่ม attribute ใหม่ → เปิด ConditionalAttributeModal
- [ ] ปุ่ม "×" ลบ attribute
- [ ] Expand/Collapse แต่ละ attribute

#### ConditionalAttributeModal
- [ ] ค้นหา attribute จากฐานข้อมูล Laravel
- [ ] แสดงรายการ attributes (ชื่อ, คำอธิบาย)
- [ ] เลือก attribute → เพิ่มใน object
- [ ] ปุ่ม "เพิ่ม", "ยกเลิก"

#### API Integration
- [ ] GET `/api/conditional-attributes` - ดึงรายการ attributes
- [ ] Store attributes ใน object.conditionalAttributes

**Dependencies:** 8.2 Convert  
**Output:** เพิ่ม/ลบ Conditional Attributes ได้

---

### 8.4 Scan Properties (1-2 วัน)
**ไฟล์: สร้าง `components/ScanPropertiesModal.tsx`, `services/scanner.ts`**

#### Scanner Service
- [ ] `scanConditionalAttributes(frmData)` - วิเคราะห์ Conditional Attributes ใน .frm
- [ ] เก็บผลลัพธ์ตาม band/object

#### ScanPropertiesModal
- [ ] ปุ่ม "สแกนคุณสมบัติ" ใน toolbar (dropdown "ไฟล์")
- [ ] แสดงผลการสแกน:
  - [ ] New attributes (ใหม่)
  - [ ] Updated attributes (แก้ไข)
  - [ ] Deleted attributes (ลบ)
- [ ] เลือกวิธีบันทึก: new_only / all / overwrite
- [ ] ปุ่ม "บันทึกลงฐานข้อมูล" → POST to Laravel API
- [ ] ปุ่ม "ปิด"

#### API Integration
- [ ] GET `/api/frm-conditions` - ดึงเงื่อนไขเดิม
- [ ] POST `/api/frm-conditions/save` - บันทึกเงื่อนไขใหม่

**Dependencies:** 8.3 Conditional Attributes  
**Output:** สแกนและบันทึก Conditional Attributes ได้

---

## Phase 9: Polish & Testing
**เป้าหมาย: ปรับปรุง UI/UX, ทดสอบ, เตรียม production**

### 9.1 UI/UX Polish (1 วัน)
**ไฟล์: ทุกไฟล์**

#### Animations
- [ ] Fade in/out สำหรับ modals
- [ ] Smooth transitions สำหรับ panels
- [ ] Bounce animation สำหรับปุ่มคัดลอก

#### Icons
- [ ] ใช้ Lucide icons แทน emoji (ถ้าต้องการ)
- [ ] Icon + label สำหรับปุ่มสำคัญ

#### Responsive
- [ ] ทดสอบบน mobile (tablet)
- [ ] ปรับ Properties Panel ให้เป็น bottom sheet บน mobile (optional)

#### Loading States
- [ ] Skeleton loading สำหรับ Canvas
- [ ] Spinner สำหรับ file parsing
- [ ] Progress bar สำหรับ save/upload (optional)

#### Error Handling
- [ ] แสดง error messages ที่ชัดเจน
- [ ] Toast notifications สำหรับ success/error

**Dependencies:** Phase 8 เสร็จ  
**Output:** UI/UX สวยงาม ใช้งานง่าย

---

### 9.2 Testing & Bug Fixing (1-2 วัน)
**ไฟล์: ทุกไฟล์**

#### Unit Tests (optional)
- [ ] Parser: `parseFrmFile()`, `generateFrmFile()`
- [ ] Generator: `objectToFrmCode()`
- [ ] Store: actions (add, update, delete, undo, redo)

#### Integration Tests
- [ ] เปิดไฟล์ .frm → แก้ไข → บันทึก → เปิดใหม่ (roundtrip)
- [ ] Undo/Redo → ทดสอบหลายครั้ง
- [ ] Split View → คัดลอกข้าม panes
- [ ] Convert → นำ code ไปใช้จริง

#### Bug Fixing
- [ ] ตรวจสอบ TypeScript errors
- [ ] ตรวจสอบ linter warnings
- [ ] แก้ไข edge cases (ไฟล์ว่าง, ไฟล์ใหญ่, ไฟล์ผิดรูปแบบ)

#### Browser Compatibility
- [ ] Chrome
- [ ] Firefox
- [ ] Safari (ถ้าใช้ Mac)
- [ ] Edge

**Dependencies:** 9.1 Polish  
**Output:** แอปใช้งานได้เสถียร ไม่มี bug สำคัญ

---

### 9.3 Migration & Deployment (0.5 วัน)
**ไฟล์: routes, navbar**

#### Route Migration
- [ ] เปลี่ยน route `/admin/frm-editor` จากเดิม → ใหม่
- [ ] หรือใช้ route ใหม่ `/admin/frm-editor-v2` ชั่วคราว
- [ ] อัพเดทลิงก์ใน navbar

#### Remove Old Code (optional)
- [ ] Backup FrmEditor.jsx เดิม
- [ ] ลบ FrmEditor.jsx เดิมออก (ถ้าพร้อม)

#### Documentation
- [ ] Update README
- [ ] สร้าง User Guide (ถ้าต้องการ)
- [ ] สร้าง Developer Guide สำหรับทีม

**Dependencies:** 9.2 Testing  
**Output:** FrmEditorNew เข้า production แทนเดิม

---

## 📝 Checklist สำหรับแต่ละ Phase

ก่อนจบแต่ละ Phase ต้องทำให้เสร็จ:
- [ ] Code ทำงานได้ตามฟีเจอร์ที่กำหนด
- [ ] ไม่มี TypeScript errors
- [ ] ไม่มี linter warnings สำคัญ
- [ ] ทดสอบฟีเจอร์ด้วยตัวเอง (manual testing)
- [ ] Git commit พร้อม commit message ชัดเจน
- [ ] Update roadmap (ติ๊ก checkbox)

---

## 🚀 Quick Start (เริ่มต้นทำงาน)

### วันนี้ → เริ่ม Phase 1
```bash
# 1. เปิด project
cd /mnt/c/Laravel/Project_KNP/Project_ShopKanokpol

# 2. เปิด files ที่จะแก้
# - resources/js/Pages/Admin/FrmEditorNew/services/parser.ts
# - resources/js/Pages/Admin/FrmEditorNew/components/Toolbar.tsx
# - resources/js/Pages/Admin/FrmEditor.jsx (อ้างอิง)

# 3. เริ่มจาก Phase 1.1: Parser Implementation
```

### ลำดับการทำงาน
1. **Phase 1.1:** Port `extractObjects()` จาก FrmEditor.jsx
2. **Phase 1.2:** สร้าง FileDropzone + integrate กับ Toolbar
3. **Phase 1.3:** ปรับปรุง Canvas (paper, dividers, zoom)
4. **Phase 1.4:** สร้างหน้า FrmEditorNew.jsx + route

**เป้าหมาย 3 วันแรก:** เปิดไฟล์ .frm และแสดงผลได้

---

## 📌 Notes

- **Undo/Redo:** ใช้งานได้อยู่แล้ว (zundo middleware ใน store) แต่ต้องทดสอบให้ดี
- **Float Precision:** เก็บพิกัดแบบ float ตอนแก้ไข, ปัด (`Math.round()`) ตอน export เท่านั้น
- **Multi-Select:** ยังไม่จำเป็นในตอนนี้ สามารถเพิ่มใน Phase 8+ (advanced)
- **Pan Mode:** มีใน store แล้ว แต่ยังไม่มี UI สำหรับเปิด/ปิด → เพิ่มใน Phase 7 (Layout)
- **Band Divider Drag:** ฟีเจอร์ซับซ้อน สามารถเลื่อนไป Phase 8+ หรือ skip ไปก่อน

---

## 🎯 Priority (ถ้าเวลาจำกัด)

### Must Have (Phase 1-6)
- เปิด/แสดง/แก้ไข/บันทึก .frm
- ลาก/ย่อขยาย objects
- เพิ่ม/ลบ objects
- Undo/Redo

### Should Have (Phase 7)
- Zoom, Layout controls
- Visibility toggles

### Nice to Have (Phase 8-9)
- Split View
- Convert to FRM code
- Scan Properties
- Conditional Attributes

---

## 📞 ต้องการความช่วยเหลือ?

เมื่อเริ่มแต่ละ Phase บอก:
- "เริ่ม Phase X.Y - [ชื่อ Phase]"
- ผมจะช่วย implement ทีละขั้นตอน แนะนำวิธี และให้ code examples

พร้อมเริ่ม Phase 1.1 ได้เลยครับ! 🚀
