import type { FrmData, FrmObject } from '../types/frm';

/** Response from POST /admin/frm-editor/parse */
export interface ParseApiResponse {
  success: boolean;
  message?: string;
  data?: {
    metadata: FrmData['metadata'] & Record<string, unknown>;
    bands: Record<string, { height: number; objects: FrmObject[] }>;
  };
  originalFilePath?: string;
  originalFileName?: string;
}

function getCsrfToken(): string {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]');
  if (meta?.content) return meta.content;
  const cookies = document.cookie.split(';');
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === 'XSRF-TOKEN') return decodeURIComponent(value ?? '');
  }
  return '';
}

/**
 * Normalize API parse response to FrmData: ensure bands shape and add _uniqueId to every object.
 */
export function normalizeApiDataToFrmData(
  apiData: NonNullable<ParseApiResponse['data']>,
  prefix = 'main'
): FrmData {
  const { metadata, bands } = apiData;
  const bandNames = ['header', 'detail', 'footer', 'foreground', 'summary'] as const;
  const result: FrmData['bands'] = {
    header: { height: bands.header?.height ?? metadata.headerHeight ?? 0, objects: [] },
    detail: { height: bands.detail?.height ?? metadata.detailHeight ?? 0, objects: [] },
    footer: { height: bands.footer?.height ?? metadata.footerHeight ?? 0, objects: [] },
    foreground: { height: bands.foreground?.height ?? 0, objects: [] },
    summary: bands.summary
      ? { height: bands.summary.height ?? metadata.summaryHeight ?? 0, objects: [] }
      : undefined,
  };

  for (const bandName of bandNames) {
    const band = bands[bandName];
    if (!band?.objects) continue;
    const target = result[bandName];
    if (!target) continue;
    target.objects = band.objects.map((obj, idx) => ({
      ...obj,
      _uniqueId: `${prefix}_${bandName}_${obj.name || obj.type}_${idx}_${Date.now()}`,
    }));
  }

  return {
    metadata: {
      name: metadata.name,
      headerHeight: metadata.headerHeight ?? 0,
      detailHeight: metadata.detailHeight ?? 0,
      footerHeight: metadata.footerHeight ?? 0,
      summaryHeight: metadata.summaryHeight,
      marginTop: metadata.marginTop ?? 0,
      marginLeft: metadata.marginLeft ?? 0,
      marginBottom: metadata.marginBottom,
      detailRowHeight: metadata.detailRowHeight ?? 500,
      orientation: metadata.orientation,
    },
    bands: result,
  };
}

/**
 * Upload .frm file to Laravel parse API and return normalized FrmData + file info.
 */
export async function parseFrmFileViaApi(file: File): Promise<{
  success: true;
  frmData: FrmData;
  originalFilePath: string;
  originalFileName: string;
} | { success: false; message: string }> {
  const csrf = getCsrfToken();
  if (!csrf) {
    return { success: false, message: 'ไม่พบ CSRF token กรุณา refresh หน้าเว็บ' };
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('_token', csrf);

  const res = await fetch('/admin/frm-editor/parse', {
    method: 'POST',
    headers: {
      'X-CSRF-TOKEN': csrf,
      'Accept': 'application/json',
    },
    credentials: 'same-origin',
    body: formData,
  });

  if (res.status === 401) {
    return { success: false, message: 'Session หมดอายุ กรุณา Login ใหม่' };
  }
  if (res.status === 419) {
    return { success: false, message: 'CSRF token ไม่ตรงกัน กรุณา refresh หน้าเว็บ' };
  }

  const json = (await res.json()) as ParseApiResponse;
  if (!json.success || !json.data) {
    return {
      success: false,
      message: json.message ?? `เกิดข้อผิดพลาด (${res.status})`,
    };
  }

  const frmData = normalizeApiDataToFrmData(json.data);
  return {
    success: true,
    frmData,
    originalFilePath: json.originalFilePath ?? '',
    originalFileName: json.originalFileName ?? file.name,
  };
}

/** Payload for Save As API */
export interface SaveFrmParams {
  fileName: string;
  langth: string;
  langen: string;
  comment?: string;
  originalFileName?: string;
}

/** Response when returnContent is true */
export interface SaveFrmResultWithContent {
  success: true;
  filePath: string;
  message: string;
  content_base64: string;
  downloadFileName: string;
}

export interface SaveFrmResult {
  success: true;
  filePath: string;
  message: string;
}

/**
 * บันทึกฟอร์มเป็นไฟล์ .FRM ผ่าน Laravel save-as API
 * ถ้า options.returnContent = true จะได้ content_base64 กลับมาเพื่อใช้ดาวน์โหลด
 */
export async function saveFrmViaApi(
  frmData: FrmData,
  params: SaveFrmParams,
  options?: { returnContent?: boolean }
): Promise<
  | SaveFrmResultWithContent
  | SaveFrmResult
  | { success: false; message: string }
> {
  const csrf = getCsrfToken();
  if (!csrf) {
    return { success: false, message: 'ไม่พบ CSRF token กรุณา refresh หน้าเว็บ' };
  }

  const meta = frmData.metadata;
  const bands = frmData.bands;
  const bandHeights = {
    header: bands.header?.height ?? meta.headerHeight ?? 0,
    detail: bands.detail?.height ?? meta.detailHeight ?? 0,
    footer: bands.footer?.height ?? meta.footerHeight ?? 0,
    summary: bands.summary?.height ?? meta.summaryHeight ?? 0,
    foreground: bands.foreground?.height ?? 0,
  };
  const detailRowHeight = meta.detailRowHeight ?? 500;

  const body: Record<string, unknown> = {
    _token: csrf,
    fileName: params.fileName.replace(/\.FRM$/i, ''),
    langth: params.langth,
    langen: params.langen,
    comment: params.comment ?? '',
    frmData: {
      metadata: meta,
      bands: {
        header: bands.header,
        detail: bands.detail,
        footer: bands.footer,
        foreground: bands.foreground,
        summary: bands.summary,
      },
    },
    bandHeights,
    detailRowHeight,
    originalFileName: params.originalFileName ?? null,
  };
  if (options?.returnContent) {
    body.return_content = true;
  }

  const res = await fetch('/admin/frm-editor/save-as', {
    method: 'POST',
    headers: {
      'X-CSRF-TOKEN': csrf,
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
    credentials: 'same-origin',
    body: JSON.stringify(body),
  });

  if (res.status === 401) {
    return { success: false, message: 'Session หมดอายุ กรุณา Login ใหม่' };
  }
  if (res.status === 419) {
    return { success: false, message: 'CSRF token ไม่ตรงกัน กรุณา refresh หน้าเว็บ' };
  }

  const json = (await res.json()) as
    | (SaveFrmResult & { content_base64?: string; downloadFileName?: string })
    | { success: false; message: string };

  if (!json.success) {
    return {
      success: false,
      message: (json as { message?: string }).message ?? 'เกิดข้อผิดพลาด',
    };
  }

  if (options?.returnContent && 'content_base64' in json && json.content_base64) {
    return {
      success: true,
      filePath: json.filePath,
      message: json.message,
      content_base64: json.content_base64,
      downloadFileName: json.downloadFileName ?? params.fileName.replace(/\.FRM$/i, '') + '.FRM',
    };
  }
  return {
    success: true,
    filePath: json.filePath,
    message: json.message,
  };
}

/**
 * สร้าง Blob และ trigger ดาวน์โหลดไฟล์จาก base64 content
 */
export function downloadFrmFromBase64(contentBase64: string, fileName: string): void {
  const binary = atob(contentBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const blob = new Blob([bytes], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.FRM') ? fileName : fileName + '.FRM';
  a.click();
  URL.revokeObjectURL(url);
}
