# 📋 FRM Convert Logic - แปลง Objects เป็น FRM Code

## สารบัญ
1. [Convert Single Object](#1-convert-single-object)
2. [Convert Multiple Objects](#2-convert-multiple-objects)
3. [Convert Entire Band](#3-convert-entire-band)
4. [Convert All Bands](#4-convert-all-bands)
5. [Convert Band Definitions](#5-convert-band-definitions)
6. [Convert Content Section](#6-convert-content-section)
7. [Helper Functions](#7-helper-functions)

---

## 1. Convert Single Object

### JavaScript Version

```javascript
/**
 * แปลง Object เดียวเป็น FRM code
 * @param {Object} obj - FRM Object (text, line, compute, rectangle)
 * @param {string} band - Band name (header, detail, footer, foreground)
 * @returns {string} FRM code string
 */
function convertObjectToFrm(obj, band) {
  const type = obj.type || 'text';
  const name = obj.name || `${type}_1`;
  const bandName = band || obj.band || 'header';
  
  // Text Object
  if (type === 'text') {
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
    let conditionalAttrs = '';
    if (obj.conditionalAttributes && Object.keys(obj.conditionalAttributes).length > 0) {
      Object.entries(obj.conditionalAttributes).forEach(([attrName, attrValue]) => {
        const escapedValue = String(attrValue).replace(/"/g, '~"');
        conditionalAttrs += ` ${attrName}="${escapedValue}"`;
      });
    }
    
    return `text(band=${bandName} alignment="${alignment}" text="${text}" border="0" color="0" x="${x}" y="${y}" height="${height}" width="${width}" html.valueishtml="0"  name=${name} visible="${visible}"  font.face="${fontFace}" font.height="-${fontSize}" font.weight="${fontWeight}"  font.family="2" font.pitch="2" font.charset="0"${conditionalAttrs} background.mode="1" background.color="536870912" background.transparency="0" background.gradient.color="${gradientColor}" background.gradient.transparency="0" background.gradient.angle="0" background.brushmode="0" background.gradient.repetition.mode="0" background.gradient.repetition.count="0" background.gradient.repetition.length="100" background.gradient.focus="0" background.gradient.scale="100" background.gradient.spread="100" tooltip.backcolor="${tooltipBackcolor}" tooltip.delay.initial="0" tooltip.delay.visible="32000" tooltip.enabled="0" tooltip.hasclosebutton="0" tooltip.icon="0" tooltip.isbubble="0" tooltip.maxwidth="0" tooltip.textcolor="${tooltipTextcolor}" tooltip.transparency="0" transparency="0" )\n`;
  }
  
  // Line Object
  else if (type === 'line') {
    const x1 = Math.round(obj.x1 || 0);
    const y1 = Math.round(obj.y1 || 0);
    const x2 = Math.round(obj.x2 || 100);
    const y2 = Math.round(obj.y2 || 0);
    const penWidth = Math.round(obj.strokeWidth || 26);
    const visible = obj.visible !== undefined ? obj.visible : '1';
    
    const gradientColor = obj.gradientColor || '0';
    const tooltipBackcolor = obj.tooltipBackcolor || '16777215';
    const tooltipTextcolor = obj.tooltipTextcolor || '0';
    
    let conditionalAttrs = '';
    if (obj.conditionalAttributes && Object.keys(obj.conditionalAttributes).length > 0) {
      Object.entries(obj.conditionalAttributes).forEach(([attrName, attrValue]) => {
        const escapedValue = String(attrValue).replace(/"/g, '~"');
        conditionalAttrs += ` ${attrName}="${escapedValue}"`;
      });
    }
    
    return `line(band=${bandName} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"  name=${name} visible="${visible}"${conditionalAttrs} pen.style="0" pen.width="${penWidth}" pen.color="0"  background.mode="2" background.color="0" background.transparency="0" background.gradient.color="${gradientColor}" background.gradient.transparency="0" background.gradient.angle="0" background.brushmode="0" background.gradient.repetition.mode="0" background.gradient.repetition.count="0" background.gradient.repetition.length="100" background.gradient.focus="0" background.gradient.scale="100" background.gradient.spread="100" tooltip.backcolor="${tooltipBackcolor}" tooltip.delay.initial="0" tooltip.delay.visible="32000" tooltip.enabled="0" tooltip.hasclosebutton="0" tooltip.icon="0" tooltip.isbubble="0" tooltip.maxwidth="0" tooltip.textcolor="${tooltipTextcolor}" tooltip.transparency="0" )\n`;
  }
  
  // Compute Object
  else if (type === 'compute') {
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
    
    let conditionalAttrs = '';
    if (obj.conditionalAttributes && Object.keys(obj.conditionalAttributes).length > 0) {
      Object.entries(obj.conditionalAttributes).forEach(([attrName, attrValue]) => {
        const escapedValue = String(attrValue).replace(/"/g, '~"');
        conditionalAttrs += ` ${attrName}="${escapedValue}"`;
      });
    }
    
    // Note: expression มี spaces รอบๆ
    return `compute(band=${bandName} alignment="${alignment}" expression=" ${expression} "border="0" color="33554432" x="${x}" y="${y}" height="${height}" width="${width}" format="${format}" html.valueishtml="0"  name=${name} visible="${visible}"  font.face="${fontFace}" font.height="-${fontSize}" font.weight="${fontWeight}"  font.family="2" font.pitch="2" font.charset="0"${conditionalAttrs} background.mode="1" background.color="536870912" background.transparency="0" background.gradient.color="${gradientColor}" background.gradient.transparency="0" background.gradient.angle="0" background.brushmode="0" background.gradient.repetition.mode="0" background.gradient.repetition.count="0" background.gradient.repetition.length="100" background.gradient.focus="0" background.gradient.scale="100" background.gradient.spread="100" tooltip.backcolor="${tooltipBackcolor}" tooltip.delay.initial="0" tooltip.delay.visible="32000" tooltip.enabled="0" tooltip.hasclosebutton="0" tooltip.icon="0" tooltip.isbubble="0" tooltip.maxwidth="0" tooltip.textcolor="${tooltipTextcolor}" tooltip.transparency="0" transparency="0" )\n`;
  }
  
  // Rectangle Object
  else if (type === 'rectangle') {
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
    
    let conditionalAttrs = '';
    if (obj.conditionalAttributes && Object.keys(obj.conditionalAttributes).length > 0) {
      Object.entries(obj.conditionalAttributes).forEach(([attrName, attrValue]) => {
        const escapedValue = String(attrValue).replace(/"/g, '~"');
        conditionalAttrs += ` ${attrName}="${escapedValue}"`;
      });
    }
    
    return `rectangle(band=${bandName} x="${x}" y="${y}" height="${height}" width="${width}"  name=${name} visible="${visible}"${conditionalAttrs} brush.hatch="${brushHatch}" brush.color="${brushColor}" pen.style="0" pen.width="${penWidth}" pen.color="${penColor}"  background.mode="2" background.color="0" background.transparency="0" background.gradient.color="${gradientColor}" background.gradient.transparency="0" background.gradient.angle="0" background.brushmode="0" background.gradient.repetition.mode="0" background.gradient.repetition.count="0" background.gradient.repetition.length="100" background.gradient.focus="0" background.gradient.scale="100" background.gradient.spread="100" tooltip.backcolor="${tooltipBackcolor}" tooltip.delay.initial="0" tooltip.delay.visible="32000" tooltip.enabled="0" tooltip.hasclosebutton="0" tooltip.icon="0" tooltip.isbubble="0" tooltip.maxwidth="0" tooltip.textcolor="${tooltipTextcolor}" tooltip.transparency="0" )\n`;
  }
  
  return '';
}
```

---

## 2. Convert Multiple Objects

```javascript
/**
 * แปลง objects หลายตัวเป็น FRM code
 * @param {Array} objects - Array of objects with { obj, band, name, type }
 * @returns {string} FRM code string
 */
function convertMultipleObjects(objects) {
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

## 3. Convert Entire Band

```javascript
/**
 * แปลง objects ทั้งหมดใน band เดียวเป็น FRM code
 * @param {Object} frmData - FRM Data object
 * @param {string} bandName - Band name (header/detail/footer/foreground)
 * @returns {string} FRM code string
 */
function convertBand(frmData, bandName) {
  if (!frmData || !frmData.bands || !frmData.bands[bandName]) {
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

## 4. Convert All Bands

```javascript
/**
 * แปลง objects ทั้งหมดจากทุก bands เป็น FRM code
 * @param {Object} frmData - FRM Data object
 * @returns {string} FRM code string
 */
function convertAllBands(frmData) {
  if (!frmData || !frmData.bands) {
    return '';
  }
  
  const allBands = ['header', 'detail', 'footer', 'foreground'];
  let totalObjects = 0;
  let result = '';
  
  result += `// ============================================\n`;
  result += `// Convert All Bands (All Objects)\n`;
  result += `// ============================================\n\n`;
  
  allBands.forEach(bandName => {
    const band = frmData.bands[bandName];
    if (band && band.objects && band.objects.length > 0) {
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
  
  return header + result.substring(result.indexOf('\n\n') + 2);
}
```

---

## 5. Convert Band Definitions

```javascript
/**
 * แปลง band definitions (heights) เป็น FRM code
 * @param {Object} bandHeights - { header: number, detail: number, footer: number }
 * @returns {string} FRM code string
 */
function convertBandDefinitions(bandHeights) {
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

## 6. Convert Content Section

```javascript
/**
 * แปลง content section ทั้งหมด (metadata, tables, etc.) เป็น FRM code
 * @param {Object} frmData - FRM Data object
 * @param {Object} bandHeights - Band heights
 * @returns {string} FRM code string
 */
function convertContentSection(frmData, bandHeights) {
  if (!frmData || !frmData.metadata || !frmData.metadata.originalSections) {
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
    if (sections.usingSuffix) {
      result += sections.usingSuffix;
    } else {
      result += '\n';
    }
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
  
  // 4.5. Band Definitions (use updated bandHeights)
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
      if (sections.retrieveSuffix) {
        result += sections.retrieveSuffix;
      } else {
        result += ' ';
      }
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

## 7. Helper Functions

### 7.1 Escape String for FRM Format

```javascript
/**
 * Escape string สำหรับ FRM format
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
function escapeFrmString(str) {
  if (!str) return '';
  let result = String(str);
  result = result.replace(/"/g, '~"'); // Escape quotes
  result = result.replace(/\r/g, ''); // Remove carriage returns
  return result;
}
```

### 7.2 Build Conditional Attributes String

```javascript
/**
 * สร้าง conditional attributes string
 * @param {Object} conditionalAttributes - Conditional attributes object
 * @returns {string} Attributes string
 */
function buildConditionalAttributes(conditionalAttributes) {
  if (!conditionalAttributes || Object.keys(conditionalAttributes).length === 0) {
    return '';
  }
  
  let result = '';
  Object.entries(conditionalAttributes).forEach(([attrName, attrValue]) => {
    const escapedValue = escapeFrmString(attrValue);
    result += ` ${attrName}="${escapedValue}"`;
  });
  
  return result;
}
```

### 7.3 Get All Objects from FrmData

```javascript
/**
 * ดึง objects ทั้งหมดจาก frmData พร้อมข้อมูล band
 * @param {Object} frmData - FRM Data object
 * @returns {Array} Array of { obj, band, name, type, id }
 */
function getAllObjects(frmData) {
  if (!frmData || !frmData.bands) {
    return [];
  }
  
  const result = [];
  const allBands = ['header', 'detail', 'footer', 'foreground'];
  
  allBands.forEach(bandName => {
    const band = frmData.bands[bandName];
    if (band && band.objects) {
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

### 1. Convert Object เดียว
```javascript
const obj = {
  type: 'text',
  name: 't_title',
  x: 1000,
  y: 500,
  width: 5000,
  height: 500,
  text: 'Hello World',
  fontSize: 12,
  alignment: 0,
  fontFace: 'CordiaUPC',
  fontWeight: '400',
  visible: '1'
};

const frmCode = convertObjectToFrm(obj, 'header');
console.log(frmCode);
```

### 2. Convert Band ทั้งหมด
```javascript
const frmData = {
  bands: {
    header: {
      objects: [
        { type: 'text', name: 't_1', x: 100, y: 100, text: 'Header Text' },
        { type: 'line', name: 'l_1', x1: 0, y1: 500, x2: 21000, y2: 500 }
      ]
    },
    detail: {
      objects: [
        { type: 'compute', name: 'c_1', x: 1000, y: 100, expression: 'sum(price)' }
      ]
    }
  }
};

const headerCode = convertBand(frmData, 'header');
console.log(headerCode);
```

### 3. Convert ทุก Bands
```javascript
const allCode = convertAllBands(frmData);
console.log(allCode);
```

### 4. Convert Band Definitions
```javascript
const bandHeights = {
  header: 2000,
  detail: 500,
  footer: 1500
};

const bandDefsCode = convertBandDefinitions(bandHeights);
console.log(bandDefsCode);
```

---

## 🎯 สิ่งที่ต้องระวัง

### 1. Escape Characters
- ✅ **Quotes (`"`)** → แปลงเป็น `~"`
- ✅ **Carriage Returns (`\r`)** → ลบออก
- ✅ **Newlines (`\n`)** → เก็บไว้ (สำหรับ text objects)

### 2. Rounding Coordinates
- ✅ **ใช้ `Math.round()`** สำหรับทุกพิกัด (x, y, width, height, x1, y1, x2, y2)
- ✅ **Font size** เก็บเป็นค่าบวก แต่ใส่ `-` ในโค้ด FRM (`font.height="-12"`)

### 3. Default Values
- ✅ ตรวจสอบว่ามี property หรือไม่ (`obj.x || 0`)
- ✅ ใช้ค่า default ที่ถูกต้อง (เช่น `fontFace='CordiaUPC'`, `alignment=0`)

### 4. Conditional Attributes
- ✅ Loop object properties และ build string
- ✅ Escape quotes ในค่า attributes

---

## 🚀 การใช้งานใน Tauri Project

### สร้าง `services/generator.js`

```javascript
// services/generator.js

export { 
  convertObjectToFrm,
  convertMultipleObjects,
  convertBand,
  convertAllBands,
  convertBandDefinitions,
  convertContentSection,
  getAllObjects
};
```

### ใช้งานใน Component

```javascript
// components/ConvertMenu.jsx
import { convertAllBands, convertBand } from '../services/generator';

const ConvertMenu = () => {
  const { frmData } = useEditorStore();
  
  const handleConvertAll = () => {
    const code = convertAllBands(frmData);
    console.log(code);
    // แสดง modal หรือ copy to clipboard
  };
  
  const handleConvertBand = (bandName) => {
    const code = convertBand(frmData, bandName);
    console.log(code);
  };
  
  return (
    <div>
      <button onClick={handleConvertAll}>Convert All</button>
      <button onClick={() => handleConvertBand('header')}>Convert Header</button>
    </div>
  );
};
```

---

## 📚 สรุป

| Function | Input | Output | ใช้สำหรับ |
|----------|-------|--------|-----------|
| `convertObjectToFrm` | obj, band | FRM code (1 object) | แปลง object เดียว |
| `convertMultipleObjects` | objects[] | FRM code (many objects) | แปลง objects หลายตัว |
| `convertBand` | frmData, bandName | FRM code (1 band) | แปลง band เดียว |
| `convertAllBands` | frmData | FRM code (all bands) | แปลงทุก bands |
| `convertBandDefinitions` | bandHeights | FRM code (definitions) | แปลง band heights |
| `convertContentSection` | frmData, bandHeights | FRM code (full content) | แปลง content section |
| `getAllObjects` | frmData | objects[] | ดึง objects ทั้งหมด |

---

**ต้องการความช่วยเหลือ?** 💬
- Copy code ไปใช้ใน project ได้เลย
- ปรับแต่งตามต้องการได้
- Port เป็น TypeScript ง่ายมาก (เพิ่ม types)
