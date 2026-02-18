import { create } from 'zustand';
import { temporal } from 'zundo';
import { FrmData, FrmObject, FrmMetadata, type FrmObjectType } from '../types/frm';

export type BandVisibilityState = Partial<Record<FrmBandName, Partial<Record<FrmObjectType, boolean>>>>;

function genUniqueId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export type FrmBandName = keyof FrmData['bands'];

/** คืนค่า band ตามตำแหน่ง Y (FRM units) จาก metadata */
export function getBandAtFrmY(meta: FrmMetadata, frmY: number): FrmBandName {
  const m = meta.marginTop ?? 0;
  const h = meta.headerHeight ?? 0;
  const d = meta.detailHeight ?? 0;
  const f = meta.footerHeight ?? 0;
  if (frmY < m + h) return 'header';
  if (frmY < m + h + d) return 'detail';
  if (frmY < m + h + d + f) return 'footer';
  return 'footer';
}

const DEFAULT_TEXT_WIDTH = 2000;
const DEFAULT_TEXT_HEIGHT = 400;
const DEFAULT_RECT_SIZE = 2000;
const DEFAULT_STROKE = 26;

/** สร้าง object เริ่มต้นสำหรับ text / compute / rectangle */
export function createDefaultFrmObject(
  type: 'text' | 'compute' | 'rectangle',
  band: FrmBandName,
  x: number,
  y: number,
  width: number = type === 'rectangle' ? DEFAULT_RECT_SIZE : DEFAULT_TEXT_WIDTH,
  height: number = type === 'rectangle' ? DEFAULT_RECT_SIZE : DEFAULT_TEXT_HEIGHT
): FrmObject {
  const base: FrmObject = {
    _uniqueId: genUniqueId(),
    type,
    name: `${type}_${Date.now()}`,
    band,
    x,
    y,
    width,
    height,
    visible: '1',
  };
  if (type === 'text') {
    base.text = 'ข้อความ';
    base.fontSize = 10;
    base.fontFace = 'sans-serif';
    base.alignment = 0;
  } else if (type === 'compute') {
    base.expression = '0';
    base.fontSize = 10;
    base.fontFace = 'sans-serif';
    base.alignment = 0;
  } else {
    base.strokeWidth = DEFAULT_STROKE;
  }
  return base;
}

/** สร้าง line เริ่มต้น */
export function createDefaultLine(
  band: FrmBandName,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): FrmObject {
  return {
    _uniqueId: genUniqueId(),
    type: 'line',
    name: `line_${Date.now()}`,
    band,
    x1,
    y1,
    x2,
    y2,
    strokeWidth: DEFAULT_STROKE,
    visible: '1',
  };
}

function findObjectInBands(
  frmData: FrmData,
  id: string
): { obj: FrmObject; band: keyof FrmData['bands'] } | null {
  const bands = frmData.bands;
  for (const key of Object.keys(bands) as (keyof FrmData['bands'])[]) {
    const band = bands[key];
    if (!band) continue;
    const obj = band.objects.find((o) => o._uniqueId === id);
    if (obj) return { obj, band: key };
  }
  return null;
}

function duplicateFrmObject(obj: FrmObject, offsetX: number, offsetY: number): FrmObject {
  const copy: FrmObject = { ...obj, _uniqueId: genUniqueId() };
  if (copy.x != null) copy.x = copy.x + offsetX;
  if (copy.y != null) copy.y = copy.y + offsetY;
  if (copy.x1 != null) copy.x1 = copy.x1 + offsetX;
  if (copy.y1 != null) copy.y1 = copy.y1 + offsetY;
  if (copy.x2 != null) copy.x2 = copy.x2 + offsetX;
  if (copy.y2 != null) copy.y2 = copy.y2 + offsetY;
  return copy;
}

export type EditorTool = 'select' | 'pan' | 'add_text' | 'add_line' | 'add_rect' | 'add_compute';

export interface SelectedObjectInfo {
  obj: FrmObject;
  band: keyof FrmData['bands'];
}

interface EditorState {
  frmData: FrmData | null;
  filePath: string | null;
  fileName: string | null;
  selectedIds: string[];
  zoom: number;
  pan: { x: number; y: number };
  tool: EditorTool;
  showCenterPoint: boolean;
  bandVisibility: BandVisibilityState;

  // Actions
  setFrmData: (data: FrmData | null) => void;
  setFilePath: (path: string | null) => void;
  setFileName: (name: string | null) => void;
  setFile: (data: FrmData, path: string, name: string) => void;
  selectObject: (id: string | null, multi?: boolean) => void;
  getSelectedObject: () => SelectedObjectInfo | null;
  updateObject: (id: string, updates: Partial<FrmObject>) => void;
  addObject: (obj: FrmObject) => void;
  deleteSelected: () => void;
  duplicateSelected: () => void;
  nudgeObject: (id: string, dx: number, dy: number) => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: { x: number; y: number }) => void;
  setTool: (tool: EditorTool) => void;
  setShowCenterPoint: (show: boolean) => void;
  setBandTypeVisible: (band: FrmBandName, type: FrmObjectType, visible: boolean) => void;
  setBandAllVisible: (band: FrmBandName, visible: boolean) => void;
  setAllVisibility: (visible: boolean) => void;
  isObjectTypeVisible: (band: FrmBandName, type: FrmObjectType) => boolean;
}

export const useEditorStore = create<EditorState>()(
  temporal(
    (set, get) => ({
      frmData: null,
      filePath: null,
      fileName: null,
      selectedIds: [],
      zoom: 100,
      pan: { x: 0, y: 0 },
      tool: 'select',
      showCenterPoint: true,
      bandVisibility: {},

      setFrmData: (data) => set({ frmData: data }),
      setFilePath: (path) => set({ filePath: path }),
      setFileName: (name) => set({ fileName: name }),
      setFile: (data, path, name) => set({ frmData: data, filePath: path, fileName: name }),
      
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

      getSelectedObject: (): SelectedObjectInfo | null => {
        const { frmData, selectedIds } = get();
        if (!frmData || selectedIds.length === 0) return null;
        const id = selectedIds[0];
        const bands = frmData.bands;
        for (const key of Object.keys(bands) as (keyof typeof bands)[]) {
          const band = bands[key];
          if (!band) continue;
          const obj = band.objects.find((o) => o._uniqueId === id);
          if (obj) return { obj, band: key };
        }
        return null;
      },

      updateObject: (id, updates) => {
        const { frmData } = get();
        if (!frmData) return;

        // Validate/clamp numeric fields
        const sanitized = { ...updates };
        if (typeof sanitized.fontSize === 'number' && sanitized.fontSize < 1) sanitized.fontSize = 1;
        if (typeof sanitized.width === 'number' && sanitized.width < 0) sanitized.width = 0;
        if (typeof sanitized.height === 'number' && sanitized.height < 0) sanitized.height = 0;
        if (typeof sanitized.strokeWidth === 'number' && sanitized.strokeWidth < 0) sanitized.strokeWidth = 0;

        const newBands = { ...frmData.bands };
        let found = false;

        Object.keys(newBands).forEach((bandKey) => {
          const key = bandKey as keyof typeof newBands;
          const band = newBands[key];
          if (!band) return;

          const objIndex = band.objects.findIndex((o) => o._uniqueId === id);
          if (objIndex !== -1) {
            const updatedObjects = [...band.objects];
            updatedObjects[objIndex] = { ...updatedObjects[objIndex], ...sanitized };
            newBands[key] = { ...band, objects: updatedObjects };
            found = true;
          }
        });

        if (found) {
          set({ frmData: { ...frmData, bands: newBands } });
        }
      },

      addObject: (obj) => {
        const { frmData } = get();
        if (!frmData) return;

        const band = obj.band;
        const existingBand = frmData.bands[band];
        if (!existingBand) return;

        const newBands = { ...frmData.bands };
        newBands[band] = {
          ...existingBand,
          objects: [...existingBand.objects, obj],
        };

        set({ frmData: { ...frmData, bands: newBands } });
      },

      deleteSelected: () => {
        const { frmData, selectedIds } = get();
        if (!frmData || selectedIds.length === 0) return;

        const newBands = { ...frmData.bands };
        
        Object.keys(newBands).forEach((bandKey) => {
          const key = bandKey as keyof typeof newBands;
          const band = newBands[key];
          if (!band) return;

          newBands[key] = {
            ...band,
            objects: band.objects.filter((o) => !selectedIds.includes(o._uniqueId!)),
          };
        });

        set({ 
          frmData: { ...frmData, bands: newBands },
          selectedIds: [] 
        });
      },

      duplicateSelected: () => {
        const { frmData, selectedIds } = get();
        if (!frmData || selectedIds.length === 0) return;

        const newIds: string[] = [];
        const offset = 200; // FRM units (~10px)

        selectedIds.forEach((id, index) => {
          const found = findObjectInBands(frmData, id);
          if (!found) return;
          const { obj } = found;
          const offX = offset * (index + 1);
          const offY = offset * (index + 1);
          const copy = duplicateFrmObject(obj, offX, offY);
          get().addObject(copy);
          if (copy._uniqueId) newIds.push(copy._uniqueId);
        });

        if (newIds.length > 0) set({ selectedIds: newIds });
      },

      nudgeObject: (id, dx, dy) => {
        const { frmData } = get();
        if (!frmData) return;

        const found = findObjectInBands(frmData, id);
        if (!found) return;
        const { obj } = found;

        if (obj.type === 'line') {
          get().updateObject(id, {
            x1: (obj.x1 ?? 0) + dx,
            y1: (obj.y1 ?? 0) + dy,
            x2: (obj.x2 ?? 0) + dx,
            y2: (obj.y2 ?? 0) + dy,
          });
        } else {
          get().updateObject(id, {
            x: (obj.x ?? 0) + dx,
            y: (obj.y ?? 0) + dy,
          });
        }
      },

      setZoom: (zoom) => set({ zoom }),
      setPan: (pan) => set({ pan }),
      setTool: (tool) => set({ tool }),
      setShowCenterPoint: (show) => set({ showCenterPoint: show }),

      setBandTypeVisible: (band, type, visible) =>
        set((s) => ({
          bandVisibility: {
            ...s.bandVisibility,
            [band]: { ...(s.bandVisibility[band] ?? {}), [type]: visible },
          },
        })),

      setBandAllVisible: (band, visible) =>
        set((s) => ({
          bandVisibility: {
            ...s.bandVisibility,
            [band]: { text: visible, line: visible, compute: visible, rectangle: visible },
          },
        })),

      setAllVisibility: (visible) =>
        set(() => ({
          bandVisibility: {
            header: { text: visible, line: visible, compute: visible, rectangle: visible },
            detail: { text: visible, line: visible, compute: visible, rectangle: visible },
            footer: { text: visible, line: visible, compute: visible, rectangle: visible },
            foreground: { text: visible, line: visible, compute: visible, rectangle: visible },
            summary: { text: visible, line: visible, compute: visible, rectangle: visible },
          },
        })),

      isObjectTypeVisible: (band, type) => {
        const v = get().bandVisibility[band]?.[type];
        return v !== false; // default true when not set
      },
    }),
    {
      limit: 100, // Undo history limit
      partialize: (state) => ({ frmData: state.frmData }), // Only track frmData changes
    }
  )
);
