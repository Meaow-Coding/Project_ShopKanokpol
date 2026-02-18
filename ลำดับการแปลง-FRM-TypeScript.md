# 📋 FRM Convert Logic - TypeScript Version

## สารบัญ
1. [Type Definitions](#1-type-definitions)
2. [Convert Single Object](#2-convert-single-object)
3. [Convert Multiple Objects](#3-convert-multiple-objects)
4. [Convert Entire Band](#4-convert-entire-band)
5. [Convert All Bands](#5-convert-all-bands)
6. [Convert Band Definitions](#6-convert-band-definitions)
7. [Convert Content Section](#7-convert-content-section)
8. [Helper Functions](#8-helper-functions)

---

## 1. Type Definitions

### ไฟล์: `types/frm.ts`

```typescript
// Object Types
export type FrmObjectType = 'text' | 'line' | 'compute' | 'rectangle';

// Band Names
export type BandName = 'header' | 'detail' | 'footer' | 'foreground' | 'summary';

// FRM Object Interface
export interface FrmObject {
  _uniqueId?: string;
  type: FrmObjectType;
  name: string;
  band: BandName;
  
  // Coordinates (float for precision)
  x?: number;
  y?: number;
  x1?: number; // For lines
  y1?: number;
  x2?: number;
  y2?: number;
  width?: number;
  height?: number;
  
  // Text/Compute properties
  text?: string;
  expression?: string;
  fontSize?: number;
  fontFace?: string;
  fontWeight?: string;
  alignment?: number; // 0=Left, 1=Right, 2=Center
  format?: string; // For compute
  
  // Appearance
  visible?: string;
  strokeWidth?: number; // For lines
  penWidth?: number; // For rectangles
  penColor?: string;
  brushColor?: string;
  brushHatch?: string;
  
  // Optional attributes
  gradientColor?: string;
  tooltipBackcolor?: string;
  tooltipTextcolor?: string;
  
  // Conditional Attributes
  conditionalAttributes?: Record<string, string | number>;
}

// Band Interface
export interface FrmBand {
  height: number;
  objects: FrmObject[];
}

// Metadata Interface
export interface FrmMetadata {
  name?: string;
  headerHeight: number;
  detailHeight: number;
  footerHeight: number;
  summaryHeight?: number;
  marginTop: number;
  marginLeft: number;
  marginBottom?: number;
  detailRowHeight: number;
  orientation?: 'portrait' | 'landscape';
  
  // Original sections for content export
  originalSections?: {
    using?: string;
    usingSuffix?: string;
    release?: string;
    datawindowName?: string;
    datawindowAttrs?: string;
    tableColumns?: string;
    retrieve?: string;
    retrieveSuffix?: string;
    filter?: string;
    filterPrefix?: string;
    filterSuffix?: string;
    arguments?: string;
    sort?: string;
    footerDeclarations?: string[];
  };
}

// FRM Data Interface
export interface FrmData {
  metadata: FrmMetadata;
  bands: {
    header: FrmBand;
    detail: FrmBand;
    footer: FrmBand;
    foreground: FrmBand;
    summary?: FrmBand;
  };
}

// Band Heights Interface
export interface BandHeights {
  header: number;
  detail: number;
  footer: number;
}

// Object with Location Info
export interface ObjectWithLocation {
  obj: FrmObject;
  band: BandName;
  name: string;
  type: FrmObjectType;
  id: string;
}
```

---

## 2. Convert Single Object

### ไฟล์: `services/generator.ts`

```typescript
import { FrmObject, BandName } from '../types/frm';

/**
 * แปลง Object เดียวเป็น FRM code
 * @param obj - FRM Object (text, line, compute, rectangle)
 * @param band - Band name (header, detail, footer, foreground)
 * @returns FRM code string
 */
export function convertObjectToFrm(obj: FrmObject, band: BandName): string {
  const type = obj.type || 'text';
  const name = obj.name || `${type}_1`;
  const bandName = band || obj.band || 'header';
  
  switch (type) {
    case 'text':
      return convertTextObject(obj, bandName, name);
    case 'line':
      return convertLineObject(obj, bandName, name);
    case 'compute':
      return convertComputeObject(obj, bandName, name);
    case 'rectangle':
      return convertRectangleObject(obj, bandName, name);
    default:
      return '';
  }
}

/**
 * แปลง Text Object เป็น FRM code
 */
function convertTextObject(obj: FrmObject, bandName: BandName, name: string): string {
  // Escape text
  let text = obj.text || '';
  text = text.replace(/"/g, '~"'); // Escape quotes
  text = text.replace(/\r/g, ''); // Remove carriage returns
  
  // Round coordinates
  const x = Math.round(obj.x || 0);
  const y = Math.round(obj.y || 0);
  const width = Math.round(obj.width || 100);
  const height = Math.round(obj.height || 50);
  const fontSize = Math.round(obj.fontSize || 10);
  const alignment = obj.alignment || 0;
  const visible = obj.visible !== undefined ? obj.visible : '1';
  const fontFace = obj.fontFace || 'CordiaUPC';
  const fontWeight = obj.fontWeight || '400';
  
  // Default values
  const gradientColor = obj.gradientColor || '0';
  const tooltipBackcolor = obj.tooltipBackcolor || '16777215';
  const tooltipTextcolor = obj.tooltipTextcolor || '0';
  
  // Build conditional attributes
  const conditionalAttrs = buildConditionalAttributes(obj.conditionalAttributes);
  
  return `text(band=${bandName} alignment="${alignment}" text="${text}" border="0" color="0" x="${x}" y="${y}" height="${height}" width="${width}" html.valueishtml="0"  name=${name} visible="${visible}"  font.face="${fontFace}" font.height="-${fontSize}" font.weight="${fontWeight}"  font.family="2" font.pitch="2" font.charset="0"${conditionalAttrs} background.mode="1" background.color="536870912" background.transparency="0" background.gradient.color="${gradientColor}" background.gradient.transparency="0" background.gradient.angle="0" background.brushmode="0" background.gradient.repetition.mode="0" background.gradient.repetition.count="0" background.gradient.repetition.length="100" background.gradient.focus="0" background.gradient.scale="100" background.gradient.spread="100" tooltip.backcolor="${tooltipBackcolor}" tooltip.delay.initial="0" tooltip.delay.visible="32000" tooltip.enabled="0" tooltip.hasclosebutton="0" tooltip.icon="0" tooltip.isbubble="0" tooltip.maxwidth="0" tooltip.textcolor="${tooltipTextcolor}" tooltip.transparency="0" transparency="0" )\n`;
}

/**
 * แปลง Line Object เป็น FRM code
 */
function convertLineObject(obj: FrmObject, bandName: BandName, name: string): string {
  const x1 = Math.round(obj.x1 || 0);
  const y1 = Math.round(obj.y1 || 0);
  const x2 = Math.round(obj.x2 || 100);
  const y2 = Math.round(obj.y2 || 0);
  const penWidth = Math.round(obj.strokeWidth || 26);
  const visible = obj.visible !== undefined ? obj.visible : '1';
  
  const gradientColor = obj.gradientColor || '0';
  const tooltipBackcolor = obj.tooltipBackcolor || '16777215';
  const tooltipTextcolor = obj.tooltipTextcolor || '0';
  
  const conditionalAttrs = buildConditionalAttributes(obj.conditionalAttributes);
  
  return `line(band=${bandName} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"  name=${name} visible="${visible}"${conditionalAttrs} pen.style="0" pen.width="${penWidth}" pen.color="0"  background.mode="2" background.color="0" background.transparency="0" background.gradient.color="${gradientColor}" background.gradient.transparency="0" background.gradient.angle="0" background.brushmode="0" background.gradient.repetition.mode="0" background.gradient.repetition.count="0" background.gradient.repetition.length="100" background.gradient.focus="0" background.gradient.scale="100" background.gradient.spread="100" tooltip.backcolor="${tooltipBackcolor}" tooltip.delay.initial="0" tooltip.delay.visible="32000" tooltip.enabled="0" tooltip.hasclosebutton="0" tooltip.icon="0" tooltip.isbubble="0" tooltip.maxwidth="0" tooltip.textcolor="${tooltipTextcolor}" tooltip.transparency="0" )\n`;
}

/**
 * แปลง Compute Object เป็น FRM code
 */
function convertComputeObject(obj: FrmObject, bandName: BandName, name: string): string {
  let expression = obj.expression || '';
  expression = expression.replace(/"/g, '~"');
  
  const x = Math.round(obj.x || 0);
  const y = Math.round(obj.y || 0);
  const width = Math.round(obj.width || 100);
  const height = Math.round(obj.height || 50);
  const fontSize = Math.abs(Math.round(obj.fontSize || -10));
  const alignment = obj.alignment || 0;
  const visible = obj.visible !== undefined ? obj.visible : '1';
  const fontFace = obj.fontFace || 'CordiaUPC';
  const fontWeight = obj.fontWeight || '400';
  const format = obj.format || '[GENERAL]';
  
  const gradientColor = obj.gradientColor || '0';
  const tooltipBackcolor = obj.tooltipBackcolor || '16777215';
  const tooltipTextcolor = obj.tooltipTextcolor || '0';
  
  const conditionalAttrs = buildConditionalAttributes(obj.conditionalAttributes);
  
  // Note: expression มี spaces รอบๆ
  return `compute(band=${bandName} alignment="${alignment}" expression=" ${expression} "border="0" color="33554432" x="${x}" y="${y}" height="${height}" width="${width}" format="${format}" html.valueishtml="0"  name=${name} visible="${visible}"  font.face="${fontFace}" font.height="-${fontSize}" font.weight="${fontWeight}"  font.family="2" font.pitch="2" font.charset="0"${conditionalAttrs} background.mode="1" background.color="536870912" background.transparency="0" background.gradient.color="${gradientColor}" background.gradient.transparency="0" background.gradient.angle="0" background.brushmode="0" background.gradient.repetition.mode="0" background.gradient.repetition.count="0" background.gradient.repetition.length="100" background.gradient.focus="0" background.gradient.scale="100" background.gradient.spread="100" tooltip.backcolor="${tooltipBackcolor}" tooltip.delay.initial="0" tooltip.delay.visible="32000" tooltip.enabled="0" tooltip.hasclosebutton="0" tooltip.icon="0" tooltip.isbubble="0" tooltip.maxwidth="0" tooltip.textcolor="${tooltipTextcolor}" tooltip.transparency="0" transparency="0" )\n`;
}

/**
 * แปลง Rectangle Object เป็น FRM code
 */
function convertRectangleObject(obj: FrmObject, bandName: BandName, name: string): string {
  const x = Math.round(obj.x || 0);
  const y = Math.round(obj.y || 0);
  const width = Math.round(obj.width || 100);
  const height = Math.round(obj.height || 50);
  const penWidth = Math.round(obj.penWidth || 26);
  const penColor = obj.penColor || '15793151';
  const brushColor = obj.brushColor || '15793151';
  const brushHatch = obj.brushHatch || '6';
  const visible = obj.visible !== undefined ? obj.visible : '1';
  
  const gradientColor = obj.gradientColor || '0';
  const tooltipBackcolor = obj.tooltipBackcolor || '16777215';
  const tooltipTextcolor = obj.tooltipTextcolor || '0';
  
  const conditionalAttrs = buildConditionalAttributes(obj.conditionalAttributes);
  
  return `rectangle(band=${bandName} x="${x}" y="${y}" height="${height}" width="${width}"  name=${name} visible="${visible}"${conditionalAttrs} brush.hatch="${brushHatch}" brush.color="${brushColor}" pen.style="0" pen.width="${penWidth}" pen.color="${penColor}"  background.mode="2" background.color="0" background.transparency="0" background.gradient.color="${gradientColor}" background.gradient.transparency="0" background.gradient.angle="0" background.brushmode="0" background.gradient.repetition.mode="0" background.gradient.repetition.count="0" background.gradient.repetition.length="100" background.gradient.focus="0" background.gradient.scale="100" background.gradient.spread="100" tooltip.backcolor="${tooltipBackcolor}" tooltip.delay.initial="0" tooltip.delay.visible="32000" tooltip.enabled="0" tooltip.hasclosebutton="0" tooltip.icon="0" tooltip.isbubble="0" tooltip.maxwidth="0" tooltip.textcolor="${tooltipTextcolor}" tooltip.transparency="0" )\n`;
}
```

---

## 3. Convert Multiple Objects

```typescript
import { ObjectWithLocation } from '../types/frm';

/**
 * แปลง objects หลายตัวเป็น FRM code
 * @param objects - Array of objects with location info
 * @returns FRM code string
 */
export function convertMultipleObjects(objects: ObjectWithLocation[]): string {
  let result = '';
  
  objects.forEach((item, index) => {
    const frmCode = convertObjectToFrm(item.obj, item.band);
    result += `// [${index + 1}] ${item.name} (${item.type}) - Band: ${item.band}\n`;
    result += `${frmCode}\n`;
  });
  
  return result;
}
```

---

## 4. Convert Entire Band

```typescript
import { FrmData, BandName } from '../types/frm';

/**
 * แปลง objects ทั้งหมดใน band เดียวเป็น FRM code
 * @param frmData - FRM Data object
 * @param bandName - Band name (header/detail/footer/foreground)
 * @returns FRM code string
 */
export function convertBand(frmData: FrmData, bandName: BandName): string {
  if (!frmData?.bands?.[bandName]) {
    return '';
  }
  
  const band = frmData.bands[bandName];
  if (!band.objects || band.objects.length === 0) {
    return `// Band ${bandName} ไม่มี objects\n`;
  }
  
  let result = '';
  result += `// ============================================\n`;
  result += `// Convert Band: ${bandName.toUpperCase()}\n`;
  result += `// Total Objects: ${band.objects.length}\n`;
  result += `// ============================================\n\n`;
  
  band.objects.forEach((obj, index) => {
    const frmCode = convertObjectToFrm(obj, bandName);
    result += `// [${index + 1}] Object: ${obj.name || 'unnamed'} (${obj.type})\n`;
    result += `${frmCode}\n`;
  });
  
  return result;
}
```

---

## 5. Convert All Bands

```typescript
import { FrmData, BandName } from '../types/frm';

/**
 * แปลง objects ทั้งหมดจากทุก bands เป็น FRM code
 * @param frmData - FRM Data object
 * @returns FRM code string
 */
export function convertAllBands(frmData: FrmData): string {
  if (!frmData?.bands) {
    return '';
  }
  
  const allBands: BandName[] = ['header', 'detail', 'footer', 'foreground'];
  let totalObjects = 0;
  let result = '';
  
  result += `// ============================================\n`;
  result += `// Convert All Bands (All Objects)\n`;
  result += `// ============================================\n\n`;
  
  allBands.forEach(bandName => {
    const band = frmData.bands[bandName];
    if (band?.objects && band.objects.length > 0) {
      result += `// ============================================\n`;
      result += `// Band: ${bandName.toUpperCase()}\n`;
      result += `// Objects: ${band.objects.length}\n`;
      result += `// ============================================\n\n`;
      
      band.objects.forEach((obj, index) => {
        const frmCode = convertObjectToFrm(obj, bandName);
        result += `// [${bandName.toUpperCase()}-${index + 1}] Object: ${obj.name || 'unnamed'} (${obj.type})\n`;
        result += `${frmCode}\n`;
        totalObjects++;
      });
      
      result += '\n';
    }
  });
  
  // Update header with total count
  const header = `// ============================================\n// Convert All Bands (All Objects)\n// Total Objects: ${totalObjects}\n// ============================================\n\n`;
  
  const contentStartIndex = result.indexOf('\n\n') + 2;
  return header + result.substring(contentStartIndex);
}
```

---

## 6. Convert Band Definitions

```typescript
import { BandHeights } from '../types/frm';

/**
 * แปลง band definitions (heights) เป็น FRM code
 * @param bandHeights - Band heights object
 * @returns FRM code string
 */
export function convertBandDefinitions(bandHeights: BandHeights): string {
  if (!bandHeights) {
    return '';
  }
  
  let result = '';
  
  result += '// ============================================\n';
  result += '// Band Definitions (ความสูงของ Band ต่างๆ)\n';
  result += '// ============================================\n';
  result += '// หมายเหตุ: ค่าเหล่านี้มาจากการปรับ divider ในโปรแกรม\n\n';
  
  // Header
  result += `header(height=${bandHeights.header} color="536870912" transparency="0" gradient.color="8421504" gradient.transparency="0" gradient.angle="0" brushmode="0" gradient.repetition.mode="0" gradient.repetition.count="0" gradient.repetition.length="100" gradient.focus="0" gradient.scale="100" gradient.spread="100" )\n`;
  
  // Summary (always 0)
  result += `summary(height=0 color="536870912" transparency="0" gradient.color="8421504" gradient.transparency="0" gradient.angle="0" brushmode="0" gradient.repetition.mode="0" gradient.repetition.count="0" gradient.repetition.length="100" gradient.focus="0" gradient.scale="100" gradient.spread="100" )\n`;
  
  // Footer
  result += `footer(height=${bandHeights.footer} color="536870912" transparency="0" gradient.color="8421504" gradient.transparency="0" gradient.angle="0" brushmode="0" gradient.repetition.mode="0" gradient.repetition.count="0" gradient.repetition.length="100" gradient.focus="0" gradient.scale="100" gradient.spread="100" )\n`;
  
  // Detail
  result += `detail(height=${bandHeights.detail} color="536870912" transparency="0" gradient.color="8421504" gradient.transparency="0" gradient.angle="0" brushmode="0" gradient.repetition.mode="0" gradient.repetition.count="0" gradient.repetition.length="100" gradient.focus="0" gradient.scale="100" gradient.spread="100" height.autosize=yes )\n`;
  
  return result;
}
```

---

## 7. Convert Content Section

```typescript
import { FrmData, BandHeights } from '../types/frm';

/**
 * แปลง content section ทั้งหมด (metadata, tables, etc.) เป็น FRM code
 * @param frmData - FRM Data object
 * @param bandHeights - Band heights
 * @returns FRM code string
 */
export function convertContentSection(frmData: FrmData, bandHeights: BandHeights): string {
  if (!frmData?.metadata?.originalSections) {
    return '';
  }
  
  const sections = frmData.metadata.originalSections;
  let result = '';
  
  // Header
  result += '// ============================================\n';
  result += '// FRM Content Section Export\n';
  result += '// ============================================\n\n';
  
  // 1. Using section
  if (sections.using) {
    result += '// ============================================\n';
    result += '// 1. USING SECTION - ประกาศตัวแปร/ฟังก์ชันที่ใช้\n';
    result += '// ============================================\n';
    result += '<using>\n';
    result += sections.using;
    result += '\n</using>';
    result += sections.usingSuffix || '\n';
    result += '\n';
  }
  
  // 2. Release version
  if (sections.release) {
    result += '// ============================================\n';
    result += '// 2. RELEASE VERSION - เวอร์ชันของ PowerBuilder\n';
    result += '// ============================================\n';
    result += `release ${sections.release};\n\n`;
  }
  
  // 3. DataWindow name
  if (sections.datawindowName) {
    result += '// ============================================\n';
    result += '// 3. DATAWINDOW NAME - ชื่อ DataWindow\n';
    result += '// ============================================\n';
    result += `<dw>$PBExportHeader$${sections.datawindowName}.srd\n\n`;
  }
  
  // 4. DataWindow attributes
  if (sections.datawindowAttrs) {
    result += '// ============================================\n';
    result += '// 4. DATAWINDOW ATTRIBUTES - คุณสมบัติของ DataWindow\n';
    result += '// ============================================\n';
    result += `datawindow(${sections.datawindowAttrs})\n\n`;
  }
  
  // 4.5. Band Definitions
  result += '// ============================================\n';
  result += '// 4.5. BAND DEFINITIONS - ความสูงของ Band ต่างๆ\n';
  result += '// ============================================\n';
  result += '// หมายเหตุ: ค่าเหล่านี้มาจากการปรับ divider ในโปรแกรม\n';
  result += convertBandDefinitions(bandHeights);
  result += '\n';
  
  // 5. Table section
  if (sections.tableColumns || sections.retrieve) {
    result += '// ============================================\n';
    result += '// 5. TABLE SECTION - ประกาศตารางและ SQL Query\n';
    result += '// ============================================\n';
    result += 'table(\n';
    
    if (sections.tableColumns) {
      result += sections.tableColumns;
    }
    
    if (sections.retrieve) {
      result += `retrieve="${sections.retrieve}"`;
      result += sections.retrieveSuffix || ' ';
    }
    
    if (sections.filter) {
      result += sections.filterPrefix || ' ';
      result += `filter="${sections.filter}"`;
      result += sections.filterSuffix || ' ';
    }
    
    if (sections.arguments) {
      result += `arguments=(${sections.arguments}) `;
    }
    
    if (sections.sort) {
      result += `sort="${sections.sort}"`;
    }
    
    result += '\n)\n\n';
  }
  
  // 6. Footer declarations
  if (sections.footerDeclarations && sections.footerDeclarations.length > 0) {
    result += '// ============================================\n';
    result += '// 6. FOOTER DECLARATIONS - การตั้งค่าการ Export/Generate\n';
    result += '// ============================================\n';
    sections.footerDeclarations.forEach((decl, index) => {
      result += `// Declaration ${index + 1}\n`;
      result += `${decl}\n`;
    });
    result += '\n';
  }
  
  return result;
}
```

---

## 8. Helper Functions

```typescript
/**
 * Escape string สำหรับ FRM format
 * @param str - String to escape
 * @returns Escaped string
 */
export function escapeFrmString(str: string | undefined): string {
  if (!str) return '';
  let result = String(str);
  result = result.replace(/"/g, '~"'); // Escape quotes
  result = result.replace(/\r/g, ''); // Remove carriage returns
  return result;
}

/**
 * สร้าง conditional attributes string
 * @param conditionalAttributes - Conditional attributes object
 * @returns Attributes string
 */
export function buildConditionalAttributes(
  conditionalAttributes?: Record<string, string | number>
): string {
  if (!conditionalAttributes || Object.keys(conditionalAttributes).length === 0) {
    return '';
  }
  
  let result = '';
  Object.entries(conditionalAttributes).forEach(([attrName, attrValue]) => {
    const escapedValue = escapeFrmString(String(attrValue));
    result += ` ${attrName}="${escapedValue}"`;
  });
  
  return result;
}

/**
 * ดึง objects ทั้งหมดจาก frmData พร้อมข้อมูล band
 * @param frmData - FRM Data object
 * @returns Array of objects with location info
 */
export function getAllObjects(frmData: FrmData): ObjectWithLocation[] {
  if (!frmData?.bands) {
    return [];
  }
  
  const result: ObjectWithLocation[] = [];
  const allBands: BandName[] = ['header', 'detail', 'footer', 'foreground'];
  
  allBands.forEach(bandName => {
    const band = frmData.bands[bandName];
    if (band?.objects) {
      band.objects.forEach((obj, index) => {
        result.push({
          obj: obj,
          band: bandName,
          name: obj.name || `${obj.type}_${index}`,
          type: obj.type,
          id: obj._uniqueId || `${bandName}_${obj.name}_${index}`
        });
      });
    }
  });
  
  return result;
}
```

---

## 📝 ตัวอย่างการใช้งาน

### 1. Setup Types

```typescript
// src/types/frm.ts
export type FrmObjectType = 'text' | 'line' | 'compute' | 'rectangle';
export type BandName = 'header' | 'detail' | 'footer' | 'foreground' | 'summary';

export interface FrmObject {
  // ... (copy from above)
}

export interface FrmData {
  // ... (copy from above)
}
```

---

### 2. Create Generator Service

```typescript
// src/services/generator.ts

import { 
  FrmObject, 
  FrmData, 
  BandName, 
  BandHeights,
  ObjectWithLocation 
} from '../types/frm';

// Copy all functions from above...

export {
  convertObjectToFrm,
  convertMultipleObjects,
  convertBand,
  convertAllBands,
  convertBandDefinitions,
  convertContentSection,
  getAllObjects,
  escapeFrmString,
  buildConditionalAttributes
};
```

---

### 3. Use in Components

```typescript
// src/components/ConvertMenu.tsx
import React from 'react';
import { useEditorStore } from '../store/editorStore';
import { 
  convertAllBands, 
  convertBand 
} from '../services/generator';
import { BandName } from '../types/frm';

interface ConvertMenuProps {
  onClose: () => void;
}

export const ConvertMenu: React.FC<ConvertMenuProps> = ({ onClose }) => {
  const frmData = useEditorStore(state => state.frmData);
  
  const handleConvertAll = (): void => {
    if (!frmData) return;
    const code = convertAllBands(frmData);
    console.log(code);
    // Show modal or copy to clipboard
  };
  
  const handleConvertBand = (bandName: BandName): void => {
    if (!frmData) return;
    const code = convertBand(frmData, bandName);
    console.log(code);
  };
  
  return (
    <div className="menu">
      <button onClick={handleConvertAll}>
        Convert All Objects
      </button>
      <button onClick={() => handleConvertBand('header')}>
        Convert Header
      </button>
      <button onClick={() => handleConvertBand('detail')}>
        Convert Detail
      </button>
      <button onClick={() => handleConvertBand('footer')}>
        Convert Footer
      </button>
      <button onClick={onClose}>
        Close
      </button>
    </div>
  );
};
```

---

### 4. Convert with Type Safety

```typescript
// Example: Convert specific object
import { FrmObject, BandName } from '../types/frm';
import { convertObjectToFrm } from '../services/generator';

const textObject: FrmObject = {
  type: 'text',
  name: 't_title',
  band: 'header',
  x: 1000,
  y: 500,
  width: 5000,
  height: 500,
  text: 'Hello TypeScript!',
  fontSize: 16,
  fontFace: 'CordiaUPC',
  fontWeight: '700',
  alignment: 1, // Center
  visible: '1'
};

const bandName: BandName = 'header';
const frmCode: string = convertObjectToFrm(textObject, bandName);
console.log(frmCode);
```

---

### 5. Use with Zustand Store (TypeScript)

```typescript
// src/store/editorStore.ts
import { create } from 'zustand';
import { temporal } from 'zundo';
import { FrmData, FrmObject, BandName } from '../types/frm';

interface EditorState {
  frmData: FrmData | null;
  selectedIds: string[];
  
  setFrmData: (data: FrmData | null) => void;
  selectObject: (id: string | null, multi?: boolean) => void;
  updateObject: (id: string, updates: Partial<FrmObject>) => void;
  addObject: (obj: FrmObject) => void;
  deleteSelected: () => void;
}

export const useEditorStore = create<EditorState>()(
  temporal(
    (set, get) => ({
      frmData: null,
      selectedIds: [],
      
      setFrmData: (data) => set({ frmData: data }),
      
      selectObject: (id, multi = false) => {
        if (!id) {
          set({ selectedIds: [] });
          return;
        }
        // ... implementation
      },
      
      updateObject: (id, updates) => {
        // ... implementation with type safety
      },
      
      addObject: (obj) => {
        // ... implementation with type safety
      },
      
      deleteSelected: () => {
        // ... implementation
      },
    }),
    {
      limit: 100,
      partialize: (state) => ({ frmData: state.frmData }),
    }
  )
);
```

---

## 🎯 ข้อดีของ TypeScript Version

### ✅ Type Safety
```typescript
// ❌ จะ error ทันที
const obj: FrmObject = {
  type: 'invalid_type', // Error: Type not assignable
  name: 't_1'
};

// ❌ จะ error ทันที
convertBand(frmData, 'invalid_band'); // Error: Argument type not assignable

// ✅ ถูกต้อง
convertBand(frmData, 'header'); // OK
```

---

### ✅ IntelliSense
```typescript
const obj: FrmObject = {
  // IntelliSense จะแสดง properties ทั้งหมด:
  // - type, name, band, x, y, width, height
  // - text, fontSize, fontFace, alignment
  // - และอื่นๆ
};

obj. // IntelliSense แสดงทุก properties พร้อม type
```

---

### ✅ Refactoring Safety
```typescript
// เปลี่ยน BandName type
export type BandName = 'header' | 'detail' | 'footer'; // ลบ 'foreground'

// TypeScript จะ error ทุกที่ที่ใช้ 'foreground'
// → แก้ได้ง่าย ไม่พลาด
```

---

## 📚 สรุป

| Feature | JavaScript | TypeScript |
|---------|------------|------------|
| **Type Safety** | ❌ | ✅ |
| **IntelliSense** | ⚠️ พอใช้ | ✅ เยี่ยม |
| **Refactor** | ⚠️ ยาก | ✅ ง่าย |
| **Catch Bugs** | ❌ Runtime | ✅ Compile Time |
| **Documentation** | ❌ ต้องเขียนเอง | ✅ Built-in |
| **Code Size** | ✅ เล็ก | ⚠️ ใหญ่ขึ้น 15% |

---

## ✅ Checklist สำหรับ Implementation

- [ ] สร้าง `src/types/frm.ts`
- [ ] Copy type definitions
- [ ] สร้าง `src/services/generator.ts`
- [ ] Copy converter functions
- [ ] Export functions
- [ ] ทดสอบ `convertObjectToFrm()`
- [ ] ทดสอบ `convertBand()`
- [ ] ทดสอบ `convertAllBands()`
- [ ] สร้าง UI component (ConvertMenu)
- [ ] เชื่อม Tauri clipboard API
- [ ] ทดสอบ end-to-end

---

**ต้องการความช่วยเหลือ?** 💬
- พร้อมใช้งานได้เลย!
- IntelliSense จะช่วยในการเขียนโค้ด
- Compiler จะจับ bugs ก่อน runtime
