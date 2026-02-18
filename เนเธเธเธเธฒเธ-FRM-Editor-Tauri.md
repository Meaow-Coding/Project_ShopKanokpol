# 🗺️ Tauri FRM Editor - Implementation Roadmap

## เป้าหมาย
สร้าง Desktop Application สำหรับแก้ไข .FRM files ด้วย Tauri + React + JavaScript + SQLite

---

## 🏗️ Technology Stack

### Frontend
- **React 18** - UI framework
- **JavaScript (ES6+)** - Programming language
- **Zustand + Zundo** - State management + Undo/Redo
- **Tailwind CSS** - Styling
- **Lucide React** - Icons

### Backend (Rust)
- **Tauri 2.x** - Desktop framework
- **Rust** - Backend logic
- **SQLite (rusqlite)** - Local database
- **serde** - Serialization/Deserialization

### Build Tool
- **Vite** - Fast bundler

---

## 📊 Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                   Tauri Window                       │
│  ┌───────────────────────────────────────────────┐  │
│  │          React Frontend (WebView)             │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │  Components (Toolbar, Canvas, etc.)     │  │  │
│  │  │  Store (Zustand + Zundo)                │  │  │
│  │  │  Services (Parser, Generator)           │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  │                    ↕ IPC                      │  │
│  └───────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────┐  │
│  │          Rust Backend (Tauri Core)            │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │  Commands (open_file, save_file, etc.)  │  │  │
│  │  │  SQLite Database (frm_files, settings)  │  │  │
│  │  │  File System Access                     │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

---

## 📋 Project Timeline

```
Phase 0: Project Setup (1 วัน)
    ↓
Phase 1: File Management (Rust Backend) (2-3 วัน)
    ↓
Phase 2: Frontend Foundation (2-3 วัน)
    ↓
Phase 3: Canvas & Rendering (2-3 วัน)
    ↓
Phase 4: Object Selection & Properties (2-3 วัน)
    ↓
Phase 5: Object Manipulation (3-4 วัน)
    ↓
Phase 6: Add & Delete Objects (2 วัน)
    ↓
Phase 7: Copy & Duplicate (2 วัน)
    ↓
Phase 8: SQLite Integration (2-3 วัน)
    ↓
Phase 9: Layout & View Controls (2 วัน)
    ↓
Phase 10: Advanced Features (4-5 วัน)
    ↓
Phase 11: Build & Distribution (2-3 วัน)
```

**รวมเวลาประมาณ: 24-32 วัน**

---

## Phase 0: Project Setup
**เป้าหมาย: สร้างโปรเจกต์ Tauri + เซ็ตอัพพื้นฐาน**

### 0.1 Create Tauri Project (0.5 วัน)
```bash
# สร้างโปรเจกต์ใหม่
npm create tauri-app@latest

# หรือใช้ template
npx create-tauri-app frm-editor-desktop
# เลือก: React + JavaScript + Vite
```

**โครงสร้างโปรเจกต์:**
```
frm-editor-desktop/
├── src/                    # React frontend
│   ├── components/
│   ├── store/
│   ├── services/
│   ├── types/
│   ├── App.tsx
│   └── main.tsx
├── src-tauri/              # Rust backend
│   ├── src/
│   │   ├── main.rs
│   │   ├── commands/       # Tauri commands
│   │   ├── database/       # SQLite setup
│   │   └── utils/
│   ├── Cargo.toml
│   └── tauri.conf.json
└── package.json
```

**Tasks:**
- [ ] สร้างโปรเจกต์ Tauri
- [ ] ติดตั้ง dependencies
- [ ] ตรวจสอบ dev server รันได้ (`npm run tauri dev`)
- [ ] ตรวจสอบ build ได้ (`npm run tauri build`)

---

### 0.2 Install Dependencies (0.5 วัน)

#### Frontend Dependencies
```bash
npm install zustand zundo
npm install tailwindcss postcss autoprefixer
npm install lucide-react
npm install clsx
```

#### Tauri Dependencies (Cargo.toml)
```toml
[dependencies]
tauri = { version = "2", features = [] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
rusqlite = { version = "0.31", features = ["bundled"] }
```

**Tasks:**
- [ ] ติดตั้ง frontend dependencies
- [ ] เพิ่ม Rust dependencies ใน `Cargo.toml`
- [ ] Setup Tailwind CSS
- [ ] สร้าง base styles

---

## Phase 1: File Management (Rust Backend)
**เป้าหมาย: อ่าน/เขียนไฟล์ .frm ผ่าน Tauri commands**

### 1.1 Tauri Commands - File Operations (2 วัน)
**ไฟล์: `src-tauri/src/commands/file.rs`**

#### Commands ที่ต้องสร้าง
```rust
#[tauri::command]
async fn open_file_dialog() -> Result<String, String> {
    // เปิด dialog เลือกไฟล์ .frm
    // Return: file path
}

#[tauri::command]
async fn read_file(path: String) -> Result<String, String> {
    // อ่านไฟล์ .frm
    // Return: file content (String)
}

#[tauri::command]
async fn save_file(path: String, content: String) -> Result<(), String> {
    // บันทึกไฟล์ .frm
}

#[tauri::command]
async fn save_file_dialog(content: String) -> Result<String, String> {
    // เปิด dialog เลือกที่บันทึก
    // บันทึกไฟล์
    // Return: saved file path
}

#[tauri::command]
async fn get_recent_files() -> Result<Vec<String>, String> {
    // ดึงรายการไฟล์ที่เปิดล่าสุด (จาก SQLite)
}
```

**Tasks:**
- [ ] สร้าง `commands/file.rs`
- [ ] Implement `open_file_dialog` (ใช้ `tauri::api::dialog`)
- [ ] Implement `read_file` (ใช้ `std::fs`)
- [ ] Implement `save_file`
- [ ] Implement `save_file_dialog`
- [ ] Implement `get_recent_files`
- [ ] Register commands ใน `main.rs`

**Testing:**
- [ ] ทดสอบเปิดไฟล์ .frm
- [ ] ทดสอบบันทึกไฟล์
- [ ] ทดสอบ error handling (ไฟล์ไม่มี, permission denied)

---

### 1.2 File Menu Integration (1 วัน)
**ไฟล์: `src/components/FileMenu.tsx`**

#### Frontend IPC Calls
```typescript
import { invoke } from '@tauri-apps/api/core';

// เปิดไฟล์
const openFile = async () => {
  try {
    const path = await invoke<string>('open_file_dialog');
    const content = await invoke<string>('read_file', { path });
    // Parse content และอัพเดท store
  } catch (error) {
    console.error(error);
  }
};

// บันทึกไฟล์
const saveFile = async (content: string, path?: string) => {
  try {
    if (path) {
      await invoke('save_file', { path, content });
    } else {
      const newPath = await invoke<string>('save_file_dialog', { content });
    }
  } catch (error) {
    console.error(error);
  }
};
```

**Tasks:**
- [ ] สร้าง FileMenu component
- [ ] เชื่อม IPC calls กับปุ่ม "เปิดไฟล์"
- [ ] เชื่อม IPC calls กับปุ่ม "บันทึก"
- [ ] แสดง error messages
- [ ] แสดง success notifications

**Dependencies:** 1.1 Tauri Commands  
**Output:** เปิด/บันทึกไฟล์ผ่าน native dialogs ได้

---

## Phase 2: Frontend Foundation
**เป้าหมาย: สร้าง store, parser (JavaScript)**

### 2.1 Data Structures (0.5 วัน)
**ไฟล์: `src/constants/defaults.js`**

- [ ] สร้างค่า default สำหรับ settings, objects

```javascript
// Default Settings
export const DEFAULT_SETTINGS = {
  zoom: 100,
  fontScale: 1.2,
  textMarginTop: 6,
  detailRowHeight: 500,
  detailRows: 23,
  formType: 'a4-portrait',
  showCenterPoint: true,
};

// Default Objects
export const DEFAULT_TEXT_OBJECT = {
  type: 'text',
  x: 1000,
  y: 500,
  width: 5000,
  height: 500,
  text: 'New Text',
  fontSize: 12,
  alignment: 0,
};

// Form Types
export const FORM_TYPES = {
  'a4-portrait': { width: 21000, height: 29700, name: 'A4 แนวตั้ง' },
  'half-a4': { width: 21000, height: 14850, name: 'ครึ่ง A4' },
  'pos-80': { width: 8000, height: 29700, name: 'POS 80มม.' },
};
```

**Tasks:**
- [ ] สร้าง constants/defaults.js
- [ ] เพิ่ม default values สำหรับทุก object types
- [ ] เพิ่ม form types, bands

---

### 2.2 Zustand Store (1 วัน)
**ไฟล์: `src/store/editorStore.js`**

- [x] Copy จาก `FrmEditorNew/store/editorStore.ts` (base มีอยู่แล้ว)
- [ ] แปลงเป็น JavaScript (ลบ type annotations)
- [ ] เพิ่ม file management state
- [ ] เพิ่ม settings state
- [ ] เพิ่ม actions สำหรับ load/save file

```javascript
import { create } from 'zustand';
import { temporal } from 'zundo';

export const useEditorStore = create(
  temporal(
    (set, get) => ({
      // File State
      frmData: null,
      filePath: null,
      fileName: null,
      isDirty: false, // มีการแก้ไขที่ยังไม่ save
      
      // Selection State
      selectedIds: [],
      zoom: 100,
      pan: { x: 0, y: 0 },
      tool: 'select',
      
      // Settings
      settings: {
        zoom: 100,
        fontScale: 1.2,
        textMarginTop: 6,
        detailRowHeight: 500,
        detailRows: 23,
        formType: 'a4-portrait',
        showCenterPoint: true,
      },
      
      // Actions
      loadFile: (path, content) => {
        // Parse content และ set frmData
        set({ filePath: path, fileName: path.split('/').pop(), isDirty: false });
      },
      
      setFrmData: (data) => set({ frmData: data, isDirty: true }),
      
      selectObject: (id, multi = false) => {
        if (!id) {
          set({ selectedIds: [] });
          return;
        }
        if (multi) {
          const current = get().selectedIds;
          if (current.includes(id)) {
            set({ selectedIds: current.filter((i) => i !== id) });
          } else {
            set({ selectedIds: [...current, id] });
          }
        } else {
          set({ selectedIds: [id] });
        }
      },
      
      updateObject: (id, updates) => {
        const { frmData } = get();
        if (!frmData) return;
        
        const newBands = { ...frmData.bands };
        // Find and update object...
        set({ frmData: { ...frmData, bands: newBands }, isDirty: true });
      },
      
      addObject: (obj) => {
        const { frmData } = get();
        if (!frmData) return;
        
        const newBands = { ...frmData.bands };
        const band = obj.band;
        newBands[band] = {
          ...newBands[band],
          objects: [...newBands[band].objects, obj],
        };
        set({ frmData: { ...frmData, bands: newBands }, isDirty: true });
      },
      
      deleteSelected: () => {
        const { frmData, selectedIds } = get();
        if (!frmData || selectedIds.length === 0) return;
        
        const newBands = { ...frmData.bands };
        Object.keys(newBands).forEach((bandKey) => {
          const band = newBands[bandKey];
          if (!band) return;
          newBands[bandKey] = {
            ...band,
            objects: band.objects.filter((o) => !selectedIds.includes(o._uniqueId)),
          };
        });
        set({ frmData: { ...frmData, bands: newBands }, selectedIds: [], isDirty: true });
      },
      
      setSettings: (newSettings) => {
        set({ settings: { ...get().settings, ...newSettings } });
      },
      
      setZoom: (zoom) => set({ zoom }),
      setPan: (pan) => set({ pan }),
      setTool: (tool) => set({ tool }),
    }),
    {
      limit: 100,
      partialize: (state) => ({ frmData: state.frmData }),
    }
  )
);
```

**Tasks:**
- [ ] สร้าง store/editorStore.js
- [ ] Implement state management (ไม่มี types)
- [ ] เพิ่ม Undo/Redo (zundo)
- [ ] เพิ่ม file management actions
- [ ] ทดสอบ store

**Dependencies:** 2.1 Data Structures  
**Output:** Store พร้อมใช้งาน

---

### 2.3 FRM Parser & Generator (2 วัน)
**ไฟล์: `src/services/parser.js`, `src/services/generator.js`**

#### Parser
- [ ] Port `parseFrmFile()` จาก `FrmEditor.jsx`
- [ ] Port `extractObjects()` จาก `FrmEditor.jsx`
- [ ] Port `extractMetadata()` จาก `FrmEditor.jsx`
- [ ] สร้าง `_uniqueId` สำหรับแต่ละ object
- [ ] Error handling

#### Generator
- [ ] Port `generateFrmFile()` จาก `FrmEditor.jsx`
- [ ] Format objects เป็น FRM code
- [ ] Math.round() พิกัดก่อน export
- [ ] Validate output

**Tasks:**
- [ ] สร้าง `parser.js` (port จาก FrmEditor.jsx)
- [ ] สร้าง `generator.js` (port จาก FrmEditor.jsx)
- [ ] แปลงเป็น JavaScript (ลบ type annotations)
- [ ] ทดสอบ parse → generate → parse (roundtrip)
- [ ] ทดสอบกับไฟล์ .frm อย่างน้อย 5 ตัว

**Dependencies:** 2.1 Data Structures  
**Output:** Parser/Generator ใช้งานได้

---

## Phase 3: Canvas & Rendering
**เป้าหมาย: แสดง FRM objects บน Canvas**

### 3.1 Canvas Component (2 วัน)
**ไฟล์: `src/components/Canvas.jsx`**

- [x] Copy จาก `FrmEditorNew/components/Canvas.tsx` (base มีอยู่แล้ว)
- [ ] แปลงเป็น JavaScript (ลบ type annotations)
- [ ] ปรับ rendering logic
- [ ] เพิ่ม A4 paper background
- [ ] เพิ่ม band divider lines
- [ ] เพิ่ม center point
- [ ] เพิ่ม zoom/pan transforms

**Tasks:**
- [ ] Copy Canvas จาก web version
- [ ] ปรับให้ทำงานกับ Tauri store
- [ ] Render text objects
- [ ] Render line objects
- [ ] Render compute objects
- [ ] Render rectangle objects
- [ ] แสดง detail rows (ซ้ำตามจำนวน)
- [ ] แสดง foreground band (overlay)

**Dependencies:** 2.2 Store, 2.3 Parser  
**Output:** Canvas แสดงผล FRM ได้

---

### 3.2 Toolbar Component (1 วัน)
**ไฟล์: `src/components/Toolbar.jsx`**

- [x] Copy จาก `FrmEditorNew/components/Toolbar.tsx` (base มีอยู่แล้ว)
- [ ] แปลงเป็น JavaScript (ลบ type annotations)
- [ ] เชื่อมกับ Tauri file commands
- [ ] ปรับ UI ให้เหมาะกับ desktop

**Tasks:**
- [ ] Copy Toolbar จาก web version
- [ ] เชื่อม "เปิดไฟล์" กับ Tauri command
- [ ] เชื่อม "บันทึก" กับ Tauri command
- [ ] แสดงชื่อไฟล์ปัจจุบัน
- [ ] แสดง unsaved indicator (*) เมื่อ `isDirty = true`
- [ ] เพิ่มปุ่ม Undo/Redo (icon only)
- [ ] เพิ่มปุ่ม Add/Delete (Thai labels)

**Dependencies:** 3.1 Canvas  
**Output:** Toolbar ครบฟังก์ชัน

---

## Phase 4: Object Selection & Properties
**เป้าหมาย: เลือก object และแก้ไขคุณสมบัติ**

### 4.1 Selection Logic (1 วัน)
**ไฟล์: `src/components/Canvas.jsx`**

- [x] onClick object → selectObject (มีอยู่แล้ว)
- [ ] แสดง highlight (stroke สีฟ้า)
- [ ] คลิกพื้นหลัง → ยกเลิกการเลือก
- [ ] Keyboard: Escape → ยกเลิกการเลือก

**Tasks:**
- [ ] เพิ่ม highlight rendering
- [ ] เพิ่ม keyboard listener (Escape)
- [ ] เพิ่ม visual feedback (cursor change)

**Dependencies:** 3.1 Canvas  
**Output:** เลือก object ได้

---

### 4.2 Properties Panel (2 วัน)
**ไฟล์: `src/components/PropertiesPanel.jsx`**

#### Base Structure
- [ ] Panel ด้านซ้าย (fixed, glass style)
- [ ] แสดงเมื่อมี selectedIds
- [ ] ซ่อนเมื่อไม่มี selection

#### Properties (ตาม object type)
- [ ] Text/Compute: x, y, width, height, text, fontSize, alignment, etc.
- [ ] Line: x1, y1, x2, y2, penWidth, sync settings
- [ ] Rectangle: x, y, width, height, penWidth, colors

#### Actions
- [ ] ปุ่ม "บันทึก" → updateObject
- [ ] ปุ่ม "รีเซ็ต" → คืนค่าเดิม
- [ ] Auto-save option (optional)

**Tasks:**
- [ ] สร้าง PropertiesPanel component
- [ ] แยก sub-components ตาม object type
- [ ] เชื่อม input fields กับ store
- [ ] เพิ่ม validation (fontSize > 0, width > 0)
- [ ] แสดง error messages

**Dependencies:** 4.1 Selection  
**Output:** Properties Panel ใช้งานได้

---

## Phase 5: Object Manipulation
**เป้าหมาย: ลาก/ย่อขยาย objects**

### 5.1 Drag Objects (2 วัน)
**ไฟล์: `src/hooks/useDrag.js`, `src/components/Canvas.jsx`**

#### useDrag Hook
```javascript
export const useDrag = (options) => {
  // onMouseDown → start drag
  // onMouseMove → calculate delta, update position
  // onMouseUp → stop drag, save to store
  // คำนวณ zoom factor
};
```

**Tasks:**
- [ ] สร้าง useDrag hook
- [ ] เพิ่ม drag logic ใน Canvas
- [ ] คำนวณ delta ตาม zoom level
- [ ] อัพเดท Properties Panel real-time
- [ ] ป้องกัน drag เมื่อเปิด pan mode

**Dependencies:** 4.1 Selection  
**Output:** ลาก object ได้

---

### 5.2 Resize Handles (1.5 วัน)
**ไฟล์: `src/components/ResizeHandles.jsx`, `src/components/Canvas.jsx`**

#### ResizeHandles Component
- [ ] 8 handles (N, NE, E, SE, S, SW, W, NW)
- [ ] แสดงเมื่อ object ถูกเลือก (text/compute/rectangle only)

#### Resize Logic
- [ ] onMouseDown → start resize
- [ ] คำนวณ width/height ใหม่
- [ ] อัพเดท x, y (สำหรับ handle ซ้าย/บน)
- [ ] ป้องกัน negative size

**Tasks:**
- [ ] สร้าง ResizeHandles component
- [ ] เพิ่ม resize logic
- [ ] Render handles บน Canvas
- [ ] ทดสอบทุก handle

**Dependencies:** 5.1 Drag  
**Output:** ย่อ/ขยาย objects ได้

---

### 5.3 Line Handles (0.5 วัน)
**ไฟล์: `src/components/Canvas.jsx`**

#### Line Endpoints
- [ ] 2 handles (start, end)
- [ ] ลาก start → อัพเดท x1, y1
- [ ] ลาก end → อัพเดท x2, y2
- [ ] Sync Axis logic
- [ ] Sync Length logic

**Tasks:**
- [ ] แสดง line handles
- [ ] เพิ่ม drag logic สำหรับ line
- [ ] Implement sync axis
- [ ] Implement sync length
- [ ] ทดสอบ horizontal/vertical lines

**Dependencies:** 5.2 Resize  
**Output:** ปรับ line endpoints ได้

---

## Phase 6: Add & Delete Objects
**เป้าหมาย: เพิ่ม/ลบ objects**

### 6.1 Delete Object (0.5 วัน)
**ไฟล์: `src/components/Toolbar.jsx`, `src/store/editorStore.js`**

- [x] ปุ่ม "ลบ" มีอยู่แล้ว
- [x] `deleteSelected()` มีอยู่แล้ว
- [ ] Keyboard: Delete key
- [ ] Confirm dialog (optional)

**Tasks:**
- [ ] เพิ่ม keyboard listener (Delete)
- [ ] เพิ่ม confirm dialog (ถ้าต้องการ)
- [ ] ทดสอบ undo/redo หลังลบ

**Dependencies:** 4.1 Selection  
**Output:** ลบ object ได้

---

### 6.2 Add Object Menu (1.5 วัน)
**ไฟล์: `src/components/AddObjectMenu.jsx`, `src/components/Toolbar.jsx`**

#### AddObjectMenu Component
- [ ] Dropdown menu
- [ ] 4 ตัวเลือก: Text, Line, Compute, Rectangle
- [ ] เลือก band (header/detail/footer/foreground)

#### Store
- [x] `addObject()` มีอยู่แล้ว
- [ ] สร้าง object พร้อม default values
- [ ] Auto-select object ใหม่

**Tasks:**
- [ ] สร้าง AddObjectMenu component
- [ ] เชื่อมกับ store
- [ ] เพิ่มปุ่ม "เพิ่ม" ใน Toolbar
- [ ] ทดสอบเพิ่มทุก object type

**Dependencies:** 6.1 Delete  
**Output:** เพิ่ม object ได้

---

## Phase 7: Copy & Duplicate
**เป้าหมาย: คัดลอก objects**

### 7.1 Duplicate Object (1 วัน)
**ไฟล์: `src/store/editorStore.js`, `src/components/Toolbar.jsx`**

#### Store
- [ ] `duplicateObject(id)` function
- [ ] Clone object + offset (+100 units)
- [ ] สร้าง `_uniqueId` ใหม่
- [ ] Auto-select object ใหม่

**Tasks:**
- [ ] Implement duplicateObject
- [ ] เพิ่มปุ่ม "ทำซ้ำ" ใน Toolbar
- [ ] Keyboard: Ctrl+D (optional)
- [ ] ทดสอบ undo/redo

**Dependencies:** 6.2 Add Object  
**Output:** คัดลอก object ได้

---

### 7.2 Copy FRM Code (1 วัน)
**ไฟล์: `src/services/generator.js`, `src/components/CopyCodeModal.jsx`**

#### Generator
- [ ] `objectToFrmCode(obj)` - แปลง object → FRM code

#### CopyCodeModal
- [ ] แสดง FRM code (textarea)
- [ ] ปุ่ม "คัดลอก" (Tauri clipboard API)
- [ ] แสดงแจ้งเตือน "คัดลอกสำเร็จ"

**Tauri Clipboard API:**
```javascript
import { writeText } from '@tauri-apps/plugin-clipboard-manager';

const copyCode = async (code) => {
  await writeText(code);
};
```

**Tasks:**
- [ ] Implement objectToFrmCode
- [ ] สร้าง CopyCodeModal
- [ ] เชื่อมกับ Tauri clipboard API
- [ ] เพิ่มเมนู "แปลง" ใน Toolbar

**Dependencies:** 7.1 Duplicate  
**Output:** แปลงและคัดลอก FRM code ได้

---

## Phase 8: SQLite Integration
**เป้าหมาย: เก็บข้อมูล recent files, settings, conditional attributes**

### 8.1 SQLite Setup (1 วัน)
**ไฟล์: `src-tauri/src/database/mod.rs`, `src-tauri/src/database/schema.sql`**

#### Database Schema
```sql
-- Recent Files
CREATE TABLE IF NOT EXISTS recent_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_path TEXT UNIQUE NOT NULL,
    file_name TEXT NOT NULL,
    last_opened INTEGER NOT NULL -- timestamp
);

-- App Settings
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

-- Conditional Attributes
CREATE TABLE IF NOT EXISTS conditional_attributes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    attribute_type TEXT,
    created_at INTEGER NOT NULL
);

-- FRM Conditions (สแกนจาก .frm)
CREATE TABLE IF NOT EXISTS frm_conditions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_path TEXT NOT NULL,
    band_name TEXT NOT NULL,
    object_name TEXT NOT NULL,
    attribute_name TEXT NOT NULL,
    condition_value TEXT,
    scanned_at INTEGER NOT NULL
);
```

**Tasks:**
- [ ] สร้าง `database/mod.rs`
- [ ] สร้าง schema.sql
- [ ] Implement `init_database()` (สร้าง tables)
- [ ] Implement `get_connection()` (connection pool)
- [ ] เรียก `init_database()` ใน `main.rs` ตอน app start

**Dependencies:** Phase 7 เสร็จ  
**Output:** SQLite database พร้อมใช้

---

### 8.2 Recent Files (1 วัน)
**ไฟล์: `src-tauri/src/commands/recent.rs`, `src/components/RecentFilesMenu.jsx`**

#### Rust Commands
```rust
#[tauri::command]
async fn add_recent_file(path: String, name: String) -> Result<(), String> {
    // เพิ่มไฟล์ใน recent_files table
    // จำกัดไม่เกิน 10 รายการ
}

#[tauri::command]
async fn get_recent_files() -> Result<Vec<RecentFile>, String> {
    // ดึงรายการไฟล์ล่าสุด (เรียงตาม last_opened DESC)
}

#[tauri::command]
async fn clear_recent_files() -> Result<(), String> {
    // ลบรายการทั้งหมด
}
```

#### Frontend Component
- [ ] RecentFilesMenu (dropdown)
- [ ] แสดงรายการไฟล์ล่าสุด (10 รายการ)
- [ ] คลิกเพื่อเปิดไฟล์
- [ ] ปุ่ม "Clear All"

**Tasks:**
- [ ] Implement Rust commands
- [ ] สร้าง RecentFilesMenu component
- [ ] เชื่อม IPC calls
- [ ] เพิ่มเมนู "Recent Files" ใน Toolbar

**Dependencies:** 8.1 SQLite Setup  
**Output:** Recent files ใช้งานได้

---

### 8.3 Settings Persistence (0.5 วัน)
**ไฟล์: `src-tauri/src/commands/settings.rs`, `src/store/editorStore.js`**

#### Rust Commands
```rust
#[tauri::command]
async fn save_settings(settings: AppSettings) -> Result<(), String> {
    // บันทึก settings ลง database (serialize เป็น JSON)
}

#[tauri::command]
async fn load_settings() -> Result<AppSettings, String> {
    // โหลด settings จาก database
}
```

#### Store Integration
- [ ] โหลด settings ตอน app start
- [ ] บันทึก settings เมื่อมีการเปลี่ยนแปลง

**Tasks:**
- [ ] Implement Rust commands
- [ ] เชื่อมกับ store
- [ ] โหลด settings ตอน mount
- [ ] Auto-save settings (debounced)

**Dependencies:** 8.2 Recent Files  
**Output:** Settings persist ข้าม sessions

---

### 8.4 Conditional Attributes (Optional, 1 วัน)
**ไฟล์: `src-tauri/src/commands/attributes.rs`**

#### Rust Commands
```rust
#[tauri::command]
async fn get_conditional_attributes() -> Result<Vec<ConditionalAttribute>, String> {}

#[tauri::command]
async fn add_conditional_attribute(attr: ConditionalAttribute) -> Result<(), String> {}

#[tauri::command]
async fn scan_frm_conditions(path: String, data: FrmData) -> Result<ScanResult, String> {}

#[tauri::command]
async fn save_frm_conditions(conditions: Vec<FrmCondition>) -> Result<(), String> {}
```

**Tasks:**
- [ ] Implement Rust commands
- [ ] Port scan logic จาก FrmEditor.jsx
- [ ] สร้าง UI components (modal, list)
- [ ] เชื่อม IPC calls

**Dependencies:** 8.3 Settings  
**Output:** Conditional Attributes ใช้งานได้

---

## Phase 9: Layout & View Controls
**เป้าหมาย: ปรับ zoom, layout, visibility**

### 9.1 Zoom Controls (0.5 วัน)
**ไฟล์: `src/components/ZoomMenu.jsx`**

- [x] `zoom` state มีอยู่แล้ว
- [ ] Dropdown: 50%, 75%, 100%, 125%, 150%, 175%, 200%
- [ ] Keyboard: Ctrl+Plus (zoom in), Ctrl+Minus (zoom out)

**Tasks:**
- [ ] สร้าง ZoomMenu component
- [ ] เพิ่ม keyboard shortcuts
- [ ] เพิ่มปุ่ม "+" "-" (optional)

**Dependencies:** Phase 8 เสร็จ  
**Output:** ปรับ zoom ได้

---

### 9.2 Layout Menu (1 วัน)
**ไฟล์: `src/components/LayoutMenu.jsx`**

#### Settings
- [ ] Form Type (A4/Half A4/POS 80mm)
- [ ] Font Scale (slider: 0.8-2.0)
- [ ] Text Margin Top (slider: 0-20px)
- [ ] Detail Row Height (input: 100-2000)
- [ ] Detail Rows (input: 1-50)
- [ ] Center Point (toggle)

**Tasks:**
- [ ] สร้าง LayoutMenu component
- [ ] เชื่อมกับ store
- [ ] แสดงค่าปัจจุบัน
- [ ] Persist settings (SQLite)

**Dependencies:** 9.1 Zoom  
**Output:** ปรับ layout ได้

---

### 9.3 Visibility Menu (0.5 วัน)
**ไฟล์: `src/components/VisibilityMenu.jsx`**

#### Toggles
- [ ] เลือก band (header/detail/footer/foreground)
- [ ] 4 checkboxes: text, line, compute, rectangle
- [ ] Toggle All

**Tasks:**
- [ ] สร้าง VisibilityMenu component
- [ ] เชื่อมกับ store
- [ ] Filter objects บน Canvas

**Dependencies:** 9.2 Layout  
**Output:** แสดง/ซ่อน objects ได้

---

## Phase 10: Advanced Features
**เป้าหมาย: Split View, Convert, Pan Mode**

### 10.1 Pan Mode (1 วัน)
**ไฟล์: `src/hooks/usePan.js`, `src/components/Canvas.jsx`**

#### usePan Hook
```javascript
export const usePan = (containerRef) => {
  // onMouseDown (pan mode) → start pan
  // onMouseMove → scroll container
  // onMouseUp → stop pan
  // cursor: 'grab' / 'grabbing'
};
```

**Tasks:**
- [ ] สร้าง usePan hook
- [ ] เพิ่ม pan logic ใน Canvas
- [ ] Toggle pan mode จาก Toolbar
- [ ] แสดง cursor change

**Dependencies:** 9.3 Visibility  
**Output:** Pan mode ใช้งานได้

---

### 10.2 Split View (2 วัน)
**ไฟล์: `src/components/SplitViewContainer.jsx`**

#### SplitViewContainer
- [ ] State: `splitMode` (boolean)
- [ ] State: `leftFrmData`, `rightFrmData`
- [ ] Layout: 2 columns (divider ลากได้)
- [ ] แต่ละฝั่งมี Canvas + Toolbar

#### Copy Across Panes
- [ ] ปุ่ม "คัดลอกไปซ้าย/ขวา"
- [ ] คัดลอก object จากฝั่งหนึ่งไปอีกฝั่ง

**Tasks:**
- [ ] สร้าง SplitViewContainer
- [ ] Implement divider drag
- [ ] Implement copy across panes
- [ ] เพิ่มปุ่ม toggle split mode

**Dependencies:** 10.1 Pan Mode  
**Output:** Split view ใช้งานได้

---

### 10.3 Convert Band/Content (1-2 วัน)
**ไฟล์: `src/services/generator.js`, `src/components/ConvertMenu.jsx`**

#### Generator Functions
- [ ] `bandToFrmCode(band, bandName)`
- [ ] `contentSectionToFrmCode(frmData)`

#### ConvertMenu
- [ ] Dropdown: "แปลง"
- [ ] ตัวเลือก:
  - [ ] แปลง Object
  - [ ] แปลง Objects ใน Band
  - [ ] แปลง Band Definition
  - [ ] แปลง Content Section
- [ ] แสดง CopyCodeModal

**Tasks:**
- [ ] Implement generator functions
- [ ] สร้าง ConvertMenu
- [ ] เชื่อมกับ CopyCodeModal

**Dependencies:** 10.2 Split View  
**Output:** Convert band/content ได้

---

## Phase 11: Build & Distribution
**เป้าหมาย: Build production และสร้าง installer**

### 11.1 App Icon & Branding (0.5 วัน)
**ไฟล์: `src-tauri/icons/`**

**Tasks:**
- [ ] สร้างไอคอนแอป (512x512, 256x256, 128x128, 32x32, 16x16)
- [ ] ใช้ `tauri icon` command สร้างไอคอนทุกขนาด
- [ ] ตั้งชื่อแอป ใน `tauri.conf.json`
- [ ] ตั้ง version, author, description

---

### 11.2 Production Build (1 วัน)
**ไฟล์: `tauri.conf.json`**

#### Build Configuration
```json
{
  "build": {
    "beforeBuildCommand": "npm run build",
    "beforeDevCommand": "npm run dev",
    "devPath": "http://localhost:5173",
    "distDir": "../dist"
  },
  "bundle": {
    "identifier": "com.yourcompany.frm-editor",
    "targets": ["msi", "nsis"], // Windows
    "windows": {
      "certificateThumbprint": null,
      "digestAlgorithm": "sha256"
    }
  }
}
```

**Tasks:**
- [ ] ตั้งค่า build config
- [ ] ทดสอบ build: `npm run tauri build`
- [ ] ตรวจสอบ bundle size
- [ ] ตรวจสอบ startup time

---

### 11.3 Installer Creation (1 วัน)
**Target Platforms:**

#### Windows
- [ ] MSI installer (ใช้ WiX)
- [ ] NSIS installer (alternative)
- [ ] Auto-update (optional)

#### macOS (ถ้าต้องการ)
- [ ] DMG
- [ ] App Bundle
- [ ] Code signing (ถ้าต้องการ deploy)

#### Linux (ถ้าต้องการ)
- [ ] AppImage
- [ ] deb package
- [ ] rpm package

**Tasks:**
- [ ] Build for Windows: `npm run tauri build -- --target x86_64-pc-windows-msvc`
- [ ] ทดสอบ installer
- [ ] ทดสอบติดตั้ง/ถอนการติดตั้ง
- [ ] เตรียม release notes

---

### 11.4 Testing & QA (0.5 วัน)

**Test Checklist:**
- [ ] เปิดไฟล์ .frm (5+ ไฟล์ต่างกัน)
- [ ] แก้ไข objects (ลาก, ย่อขยาย, แก้ properties)
- [ ] เพิ่ม/ลบ objects
- [ ] Undo/Redo (10+ actions)
- [ ] บันทึกไฟล์
- [ ] เปิดไฟล์ที่บันทึกแล้ว (verify)
- [ ] Import ไฟล์ที่บันทึกกลับเข้าโปรแกรมเดิม (SeniorSoft)
- [ ] Recent files
- [ ] Settings persistence
- [ ] Split view
- [ ] Copy/Duplicate
- [ ] Convert to FRM code
- [ ] Zoom/Pan
- [ ] Visibility toggles

---

### 11.5 Documentation (0.5 วัน)

**Documents ที่ต้องสร้าง:**
- [ ] README.md (โปรเจกต์)
- [ ] USER_GUIDE.md (คู่มือผู้ใช้)
- [ ] DEVELOPER_GUIDE.md (คู่มือนักพัฒนา)
- [ ] CHANGELOG.md (บันทึกการเปลี่ยนแปลง)
- [ ] LICENSE (ถ้าต้องการ)

---

## 📝 Quick Start Commands

### Development
```bash
# Clone (ถ้าใช้ git)
git clone <repo>
cd frm-editor-desktop

# Install dependencies
npm install

# Run dev server
npm run tauri dev

# Build for production
npm run tauri build
```

### Project Structure
```
frm-editor-desktop/
├── src/                          # React frontend
│   ├── components/
│   │   ├── Toolbar.tsx
│   │   ├── Canvas.tsx
│   │   ├── PropertiesPanel.tsx
│   │   ├── FileMenu.tsx
│   │   ├── AddObjectMenu.tsx
│   │   ├── CopyCodeModal.tsx
│   │   ├── ZoomMenu.tsx
│   │   ├── LayoutMenu.tsx
│   │   ├── VisibilityMenu.tsx
│   │   └── SplitViewContainer.tsx
│   ├── hooks/
│   │   ├── useDrag.ts
│   │   └── usePan.ts
│   ├── services/
│   │   ├── parser.ts
│   │   └── generator.ts
│   ├── store/
│   │   └── editorStore.ts
│   ├── types/
│   │   └── frm.ts
│   ├── App.tsx
│   └── main.tsx
├── src-tauri/                    # Rust backend
│   ├── src/
│   │   ├── commands/
│   │   │   ├── file.rs
│   │   │   ├── recent.rs
│   │   │   ├── settings.rs
│   │   │   └── attributes.rs
│   │   ├── database/
│   │   │   ├── mod.rs
│   │   │   └── schema.sql
│   │   └── main.rs
│   ├── Cargo.toml
│   └── tauri.conf.json
└── package.json
```

---

## 🎯 Priority Levels

### Must Have (Phase 0-7) ⭐⭐⭐
- Project setup
- File management (open/save)
- Canvas rendering
- Selection & properties
- Object manipulation (drag/resize)
- Add/delete objects
- Copy/duplicate
- Undo/Redo

### Should Have (Phase 8-9) ⭐⭐
- SQLite (recent files, settings)
- Zoom controls
- Layout settings
- Visibility toggles

### Nice to Have (Phase 10-11) ⭐
- Pan mode
- Split view
- Convert to FRM code
- Conditional attributes (scan)
- Build & distribution

---

## 🚀 เริ่มต้น

### วันนี้ → เริ่ม Phase 0
```bash
# 1. สร้างโปรเจกต์
npm create tauri-app@latest

# 2. ตั้งค่า
# - ชื่อ: frm-editor-desktop
# - Framework: React
# - Language: TypeScript
# - Bundler: Vite

# 3. ทดสอบ
cd frm-editor-desktop
npm install
npm run tauri dev
```

**เป้าหมาย 1 วันแรก:** โปรเจกต์รันได้, dependencies ติดตั้งครบ

---

## 📌 Important Notes

### Tauri-Specific
- **File Access:** ใช้ Rust commands, ไม่ใช่ Web File API
- **Clipboard:** ใช้ `@tauri-apps/plugin-clipboard-manager`
- **Dialogs:** ใช้ `@tauri-apps/plugin-dialog`
- **SQLite:** ใช้ `rusqlite` (Rust side)
- **IPC:** ใช้ `invoke()` จาก `@tauri-apps/api/core`

### Performance
- Parser/Generator ควรอยู่ฝั่ง JavaScript (ง่ายต่อการ port จาก FrmEditor.jsx)
- ถ้าต้องการ performance สูง สามารถย้าย parser ไป Rust ได้ (Phase 10+)

### Float Precision
- เก็บพิกัดแบบ float ตอนแก้ไข
- ปัด (`Math.round()`) ตอน export เท่านั้น

### Undo/Redo
- ใช้ zundo (เหมือน web version)
- ทำงานได้ดี, ไม่ต้องเปลี่ยน

---

## ❓ ต้องการความช่วยเหลือ?

เมื่อเริ่มแต่ละ Phase บอก:
- **"เริ่ม Phase X.Y - [ชื่อ Phase]"**
- ผมจะช่วย implement, ให้ code examples, และ troubleshoot

พร้อมเริ่ม Phase 0 ได้เลยครับ! 🚀
