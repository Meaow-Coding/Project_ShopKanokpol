import type { FrmObject } from '../types/frm';

function esc(s: string): string {
  return s.replace(/"/g, '~"').replace(/\r/g, '');
}

function round(n: number): number {
  return Math.round(n);
}

/**
 * แปลง object เดียวเป็นบรรทัด FRM code (รูปแบบเดียวกับที่ใช้ในไฟล์ .FRM)
 */
export function objectToFrmCode(obj: FrmObject, bandName: string): string {
  const band = bandName || obj.band;
  const name = obj.name || `${obj.type}_1`;
  const visible = obj.visible ?? '1';

  if (obj.type === 'text') {
    const text = esc(obj.text ?? '');
    const x = round(obj.x ?? 0);
    const y = round(obj.y ?? 0);
    const width = round(obj.width ?? 100);
    const height = round(obj.height ?? 50);
    const fontSize = -(Math.abs(round(obj.fontSize ?? 10)));
    const alignment = obj.alignment ?? 0;
    const fontFace = esc(obj.fontFace ?? 'CordiaUPC');
    const fontWeight = obj.fontWeight ?? 400;
    return `text(band=${band} alignment="${alignment}" text="${text}" border="0" color="0" x="${x}" y="${y}" height="${height}" width="${width}" html.valueishtml="0"  name=${name} visible="${visible}"  font.face="${fontFace}" font.height="${fontSize}" font.weight="${fontWeight}"  font.family="2" font.pitch="2" font.charset="0" background.mode="1" background.color="536870912" )\n`;
  }

  if (obj.type === 'line') {
    const x1 = round(obj.x1 ?? 0);
    const y1 = round(obj.y1 ?? 0);
    const x2 = round(obj.x2 ?? 100);
    const y2 = round(obj.y2 ?? 0);
    const penWidth = round(obj.strokeWidth ?? 26);
    return `line(band=${band} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"  name=${name} visible="${visible}" pen.style="0" pen.width="${penWidth}" pen.color="0"  background.mode="2" )\n`;
  }

  if (obj.type === 'compute') {
    const expression = esc(obj.expression ?? '');
    const x = round(obj.x ?? 0);
    const y = round(obj.y ?? 0);
    const width = round(obj.width ?? 100);
    const height = round(obj.height ?? 50);
    const fontSize = -(Math.abs(round(obj.fontSize ?? 10)));
    const alignment = obj.alignment ?? 0;
    const fontFace = esc(obj.fontFace ?? 'CordiaUPC');
    const format = esc((obj as FrmObject & { format?: string }).format ?? '[GENERAL]');
    return `compute(band=${band} alignment="${alignment}" expression=" ${expression} "border="0" color="33554432" x="${x}" y="${y}" height="${height}" width="${width}" format="${format}" html.valueishtml="0"  name=${name} visible="${visible}"  font.face="${fontFace}" font.height="${fontSize}"  font.family="2" font.pitch="2" font.charset="0" background.mode="1" )\n`;
  }

  if (obj.type === 'rectangle') {
    const x = round(obj.x ?? 0);
    const y = round(obj.y ?? 0);
    const width = round(obj.width ?? 100);
    const height = round(obj.height ?? 50);
    const penWidth = round(obj.strokeWidth ?? obj.penWidth ?? 26);
    const penColor = (obj as FrmObject & { penColor?: string }).penColor ?? '15793151';
    const brushColor = (obj as FrmObject & { brushColor?: string }).brushColor ?? '15793151';
    const brushHatch = (obj as FrmObject & { brushHatch?: string }).brushHatch ?? '6';
    return `rectangle(band=${band} x="${x}" y="${y}" height="${height}" width="${width}"  name=${name} visible="${visible}" brush.hatch="${brushHatch}" brush.color="${brushColor}" pen.style="0" pen.width="${penWidth}" pen.color="${penColor}"  background.mode="2" )\n`;
  }

  return '';
}
