# 🚀 สร้างโปรเจกต์ Tauri Desktop App ใน Cursor

## 📋 ขั้นตอนการสร้างโปรเจกต์ใหม่

### วิธีที่ 1: สร้างในโฟลเดอร์ใหม่ (แนะนำ ⭐)

#### ขั้นตอนที่ 1: สร้างโฟลเดอร์โปรเจกต์ใหม่

```bash
# ไปที่โฟลเดอร์ที่ต้องการ (นอก Laravel project)
cd C:\Laravel\Project_KNP

# สร้างโฟลเดอร์ใหม่
mkdir frm-editor-desktop
cd frm-editor-desktop
```

#### ขั้นตอนที่ 2: สร้างโปรเจกต์ Tauri

```bash
# สร้างโปรเจกต์ Tauri
npm create tauri-app@latest .

# หรือสร้างในโฟลเดอร์ย่อย
npm create tauri-app@latest frm-editor-desktop
```

**คำถามที่ Tauri จะถาม:**
```
? Project name: frm-editor-desktop
? Which package manager do you want to use? npm
? Which UI template would you like to use?
  ❯ Vanilla (HTML/CSS/JS)
    React
    Vue
    Svelte
    Angular
    Solid
    Preact
```

**เลือก:**
- ✅ **React** (เพราะคุณใช้ React อยู่แล้ว)
- ✅ **npm** (package manager)

#### ขั้นตอนที่ 3: เปิดใน Cursor

1. เปิด Cursor
2. File → Open Folder
3. เลือกโฟลเดอร์ `frm-editor-desktop`

---

### วิธีที่ 2: สร้างในโฟลเดอร์ย่อยของ Laravel (ไม่แนะนำ)

```bash
# ใน Laravel project
cd C:\Laravel\Project_KNP\Project_ShopKanokpol
mkdir desktop-app
cd desktop-app
npm create tauri-app@latest .
```

**ข้อเสีย:**
- ❌ ปนกับ Laravel project
- ❌ Git history ร่วมกัน
- ❌ อาจสับสน

---

## 🛠️ Setup ใน Cursor

### 1. ติดตั้ง Dependencies

```bash
# ใน terminal ของ Cursor
npm install

# ติดตั้ง dependencies เพิ่มเติม (ถ้าต้องการ)
npm install axios
npm install @tauri-apps/plugin-fs
npm install @tauri-apps/plugin-dialog
```

### 2. ตรวจสอบโครงสร้างโปรเจกต์

```
frm-editor-desktop/
├── src/                    # React Frontend
│   ├── App.tsx
│   ├── App.css
│   └── main.tsx
├── src-tauri/              # Rust Backend
│   ├── src/
│   │   ├── main.rs
│   │   └── lib.rs
│   └── Cargo.toml
├── public/
├── package.json
├── vite.config.ts
└── tauri.conf.json
```

### 3. Run Development

```bash
# ใน terminal ของ Cursor
npm run tauri dev
```

**ผลลัพธ์:**
- ✅ เปิดหน้าต่าง Desktop App
- ✅ Hot reload (แก้ไขแล้วเห็นผลทันที)
- ✅ Dev tools (F12)

---

## 📝 แก้ไข Configuration

### vite.config.ts

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    watch: {
      ignored: ['**/src-tauri/**'],
    },
  },
});
```

### tauri.conf.json

```json
{
  "build": {
    "beforeDevCommand": "npm run dev",
    "beforeBuildCommand": "npm run build",
    "devPath": "http://localhost:1420",
    "distDir": "../dist"
  },
  "package": {
    "productName": "FRM Editor",
    "version": "1.0.0"
  },
  "tauri": {
    "allowlist": {
      "fs": {
        "all": true,
        "readFile": true,
        "writeFile": true,
        "scope": ["$APPDATA/**", "$DOCUMENT/**", "C:/SeniorSoft ProMaxx/**"]
      },
      "dialog": {
        "all": true,
        "open": true,
        "save": true
      }
    },
    "windows": [
      {
        "title": "FRM Editor",
        "width": 1200,
        "height": 800,
        "resizable": true,
        "fullscreen": false
      }
    ]
  }
}
```

---

## 🔧 สร้างไฟล์เริ่มต้น

### 1. สร้าง TypeScript Types

สร้างไฟล์ `src/types/frm.ts`:

```typescript
export interface FrmMetadata {
  name?: string;
  headerHeight: number;
  detailHeight: number;
  footerHeight: number;
  marginTop: number;
  marginLeft: number;
  detailRowHeight: number;
}

export interface FrmObject {
  type: 'text' | 'line' | 'compute' | 'rectangle';
  name: string;
  band: 'header' | 'detail' | 'footer' | 'foreground';
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  text?: string;
  fontSize?: number;
  // ... เพิ่มตามต้องการ
}

export interface FrmData {
  metadata: FrmMetadata;
  bands: {
    header: { height: number; objects: FrmObject[] };
    detail: { height: number; objects: FrmObject[] };
    footer: { height: number; objects: FrmObject[] };
    foreground: { height: number; objects: FrmObject[] };
  };
}
```

### 2. สร้าง FRM Parser Service

สร้างไฟล์ `src/services/frmParser.ts`:

```typescript
import { FrmData } from '../types/frm';

export function parseFrmFile(content: string): FrmData {
  // TODO: Port logic จาก PHP
  // 1. Extract metadata
  // 2. Extract objects
  // 3. Group by bands
  
  return {
    metadata: {
      headerHeight: 0,
      detailHeight: 0,
      footerHeight: 0,
      marginTop: 0,
      marginLeft: 0,
      detailRowHeight: 0,
    },
    bands: {
      header: { height: 0, objects: [] },
      detail: { height: 0, objects: [] },
      footer: { height: 0, objects: [] },
      foreground: { height: 0, objects: [] },
    },
  };
}

export function generateFrmFile(data: FrmData): string {
  // TODO: Port logic จาก PHP
  return '';
}
```

### 3. สร้าง File Service

สร้างไฟล์ `src/services/fileService.ts`:

```typescript
import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';
import { open, save } from '@tauri-apps/plugin-dialog';

export async function openFrmFile(): Promise<{ path: string; content: string } | null> {
  try {
    const selected = await open({
      filters: [{ name: 'FRM Files', extensions: ['frm'] }],
      multiple: false,
    });

    if (selected && typeof selected === 'string') {
      const content = await readTextFile(selected);
      return { path: selected, content };
    }
    return null;
  } catch (error) {
    console.error('Failed to open file:', error);
    return null;
  }
}

export async function saveFrmFile(path: string, content: string): Promise<boolean> {
  try {
    await writeTextFile(path, content);
    return true;
  } catch (error) {
    console.error('Failed to save file:', error);
    return false;
  }
}

export async function saveAsFrmFile(content: string): Promise<string | null> {
  try {
    const selected = await save({
      filters: [{ name: 'FRM Files', extensions: ['frm'] }],
    });

    if (selected) {
      await writeTextFile(selected, content);
      return selected;
    }
    return null;
  } catch (error) {
    console.error('Failed to save file:', error);
    return null;
  }
}
```

### 4. สร้าง FrmEditor Component

สร้างไฟล์ `src/components/FrmEditor.tsx`:

```typescript
import React, { useState } from 'react';
import { openFrmFile, saveFrmFile, saveAsFrmFile } from '../services/fileService';
import { parseFrmFile, generateFrmFile } from '../services/frmParser';
import { FrmData } from '../types/frm';

export function FrmEditor() {
  const [frmData, setFrmData] = useState<FrmData | null>(null);
  const [filePath, setFilePath] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleOpen = async () => {
    setIsLoading(true);
    const result = await openFrmFile();
    if (result) {
      const parsed = parseFrmFile(result.content);
      setFrmData(parsed);
      setFilePath(result.path);
    }
    setIsLoading(false);
  };

  const handleSave = async () => {
    if (!frmData || !filePath) return;
    
    setIsLoading(true);
    const content = generateFrmFile(frmData);
    const success = await saveFrmFile(filePath, content);
    if (success) {
      alert('บันทึกสำเร็จ!');
    }
    setIsLoading(false);
  };

  const handleSaveAs = async () => {
    if (!frmData) return;
    
    setIsLoading(true);
    const content = generateFrmFile(frmData);
    const newPath = await saveAsFrmFile(content);
    if (newPath) {
      setFilePath(newPath);
      alert('บันทึกสำเร็จ!');
    }
    setIsLoading(false);
  };

  return (
    <div className="h-screen flex flex-col">
      {/* Toolbar */}
      <div className="p-2 border-b flex gap-2">
        <button 
          onClick={handleOpen} 
          disabled={isLoading}
          className="px-4 py-2 bg-blue-500 text-white rounded"
        >
          เปิดไฟล์
        </button>
        <button 
          onClick={handleSave} 
          disabled={!frmData || isLoading}
          className="px-4 py-2 bg-green-500 text-white rounded"
        >
          บันทึก
        </button>
        <button 
          onClick={handleSaveAs} 
          disabled={!frmData || isLoading}
          className="px-4 py-2 bg-gray-500 text-white rounded"
        >
          บันทึกเป็น...
        </button>
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-auto bg-gray-100">
        {frmData ? (
          <div className="p-4">
            <h2 className="text-xl font-bold mb-4">FRM Editor</h2>
            <p>File: {filePath}</p>
            <p>Header Height: {frmData.metadata.headerHeight}</p>
            {/* TODO: Port canvas จาก web version */}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500">กรุณาเปิดไฟล์ .frm</p>
          </div>
        )}
      </div>
    </div>
  );
}
```

### 5. แก้ไข App.tsx

```typescript
import React from 'react';
import { FrmEditor } from './components/FrmEditor';
import './App.css';

function App() {
  return <FrmEditor />;
}

export default App;
```

---

## 🚀 คำสั่งที่ใช้บ่อย

```bash
# Development
npm run tauri dev

# Build Production
npm run tauri build

# Build for specific platform
npm run tauri build -- --target x86_64-pc-windows-msvc

# Clean build
npm run tauri build -- --debug
```

---

## 📦 Dependencies ที่ต้องติดตั้ง

```bash
# Core Tauri
npm install @tauri-apps/api@latest

# File System
npm install @tauri-apps/plugin-fs@latest

# Dialog (File picker)
npm install @tauri-apps/plugin-dialog@latest

# HTTP Client (สำหรับ API)
npm install axios

# UI (ถ้าต้องการ)
npm install tailwindcss postcss autoprefixer
```

---

## ✅ Checklist

- [ ] สร้างโปรเจกต์ Tauri ใหม่
- [ ] เปิดใน Cursor
- [ ] ติดตั้ง dependencies
- [ ] สร้าง TypeScript types
- [ ] สร้าง FRM parser service
- [ ] สร้าง File service
- [ ] สร้าง FrmEditor component
- [ ] ทดสอบเปิด/บันทึกไฟล์
- [ ] Port canvas จาก web version

---

## 🎯 สรุป

**สร้างโปรเจกต์ใหม่ใน Cursor ง่ายกว่าเพราะ:**
- ✅ แยกโปรเจกต์ชัดเจน
- ✅ ไม่กระทบโค้ดเดิม
- ✅ ทดสอบได้อิสระ
- ✅ Deploy แยกได้

**ขั้นตอน:**
1. สร้างโฟลเดอร์ใหม่
2. `npm create tauri-app@latest`
3. เปิดใน Cursor
4. Port code จาก web version

**เวลา: ~30 นาที - 1 ชั่วโมง**
