import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useEditorStore } from '../store/editorStore';
import type { FrmObject, FrmData } from '../types/frm';

const BAND_OPTIONS: { value: FrmObject['band']; label: string }[] = [
  { value: 'header', label: 'Header' },
  { value: 'detail', label: 'Detail' },
  { value: 'footer', label: 'Footer' },
  { value: 'foreground', label: 'Foreground' },
  { value: 'summary', label: 'Summary' },
];

function getSelected(frmData: FrmData | null, selectedIds: string[]): { obj: FrmObject; band: keyof FrmData['bands'] } | null {
  if (!frmData || selectedIds.length === 0) return null;
  const id = selectedIds[0];
  const bands = frmData.bands;
  for (const key of Object.keys(bands) as (keyof FrmData['bands'])[]) {
    const band = bands[key];
    if (!band) continue;
    const obj = band.objects.find((o) => o._uniqueId === id);
    if (obj) return { obj, band: key };
  }
  return null;
}

export const PropertiesPanel: React.FC = () => {
  const frmData = useEditorStore((s) => s.frmData);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const updateObject = useEditorStore((s) => s.updateObject);
  const selectObject = useEditorStore((s) => s.selectObject);

  const selected = useMemo(() => getSelected(frmData, selectedIds), [frmData, selectedIds]);
  const [draft, setDraft] = useState<FrmObject | null>(null);
  const lastSyncedIdRef = useRef<string | null>(null);

  // ใช้เฉพาะ primitive (id) เป็น dependency เพื่อไม่ให้ effect รันทุกครั้งที่ selected เป็น reference ใหม่ (ป้องกัน Error #185)
  const selectedId = selected?.obj._uniqueId ?? null;
  useEffect(() => {
    if (selectedId === lastSyncedIdRef.current) return;
    lastSyncedIdRef.current = selectedId;
    if (!selectedId) {
      setDraft(null);
      return;
    }
    const state = useEditorStore.getState();
    const sel = getSelected(state.frmData, state.selectedIds);
    if (sel) setDraft({ ...sel.obj });
    else setDraft(null);
  }, [selectedId]);

  if (!selected || !draft) return null;

  const { obj, band } = selected;
  const id = obj._uniqueId!;

  const handleSave = () => {
    updateObject(id, { ...draft });
  };

  const handleReset = () => {
    setDraft({ ...obj });
  };

  const handleClose = () => {
    selectObject(null);
  };

  const update = (updates: Partial<FrmObject>) => {
    setDraft((prev) => (prev ? { ...prev, ...updates } : null));
  };

  const num = (v: unknown): number => (typeof v === 'number' && !Number.isNaN(v) ? v : 0);

  return (
    <div className="absolute top-14 right-4 w-80 max-h-[calc(100vh-6rem)] overflow-y-auto bg-white/95 backdrop-blur border border-gray-200 rounded-lg shadow-xl z-50 p-4">
      <div className="flex items-center justify-between mb-3 pb-2 border-b">
        <h3 className="font-semibold text-gray-800">คุณสมบัติ</h3>
        <button
          type="button"
          onClick={handleClose}
          className="text-gray-400 hover:text-gray-600 p-1"
          aria-label="ปิด"
        >
          ✕
        </button>
      </div>

      <div className="space-y-3 text-sm">
        <div>
          <label className="block text-gray-500 mb-0.5">ประเภท</label>
          <span className="inline-block px-2 py-1 bg-gray-100 rounded text-gray-700 capitalize">
            {draft.type}
          </span>
        </div>

        <div>
          <label htmlFor="prop-name" className="block text-gray-500 mb-0.5">Name</label>
          <input
            id="prop-name"
            type="text"
            value={draft.name ?? ''}
            onChange={(e) => update({ name: e.target.value })}
            className="w-full border border-gray-300 rounded px-2 py-1.5"
            aria-label="Name"
          />
        </div>

        <div>
          <label htmlFor="prop-band" className="block text-gray-500 mb-0.5">Band</label>
          <select
            id="prop-band"
            value={draft.band}
            onChange={(e) => update({ band: e.target.value as FrmObject['band'] })}
            className="w-full border border-gray-300 rounded px-2 py-1.5"
            aria-label="Band"
          >
            {BAND_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="prop-visible" className="block text-gray-500 mb-0.5">Visible</label>
          <input
            id="prop-visible"
            type="text"
            value={draft.visible ?? ''}
            onChange={(e) => update({ visible: e.target.value })}
            className="w-full border border-gray-300 rounded px-2 py-1.5"
            placeholder="1 หรือ expression"
            aria-label="Visible"
          />
        </div>

        {/* Common position for text/compute/rectangle */}
        {(draft.type === 'text' || draft.type === 'compute' || draft.type === 'rectangle') && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="prop-x" className="block text-gray-500 mb-0.5">X</label>
                <input
                  id="prop-x"
                  type="number"
                  value={num(draft.x)}
                  onChange={(e) => update({ x: parseFloat(e.target.value) || 0 })}
                  className="w-full border border-gray-300 rounded px-2 py-1.5"
                  aria-label="X"
                />
              </div>
              <div>
                <label htmlFor="prop-y" className="block text-gray-500 mb-0.5">Y</label>
                <input
                  id="prop-y"
                  type="number"
                  value={num(draft.y)}
                  onChange={(e) => update({ y: parseFloat(e.target.value) || 0 })}
                  className="w-full border border-gray-300 rounded px-2 py-1.5"
                  aria-label="Y"
                />
              </div>
            </div>
            {(draft.type === 'text' || draft.type === 'compute' || draft.type === 'rectangle') && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="prop-width" className="block text-gray-500 mb-0.5">Width</label>
                  <input
                    id="prop-width"
                    type="number"
                    value={num(draft.width)}
                    onChange={(e) => update({ width: parseFloat(e.target.value) || 0 })}
                    className="w-full border border-gray-300 rounded px-2 py-1.5"
                    aria-label="Width"
                  />
                </div>
                <div>
                  <label htmlFor="prop-height" className="block text-gray-500 mb-0.5">Height</label>
                  <input
                    id="prop-height"
                    type="number"
                    value={num(draft.height)}
                    onChange={(e) => update({ height: parseFloat(e.target.value) || 0 })}
                    className="w-full border border-gray-300 rounded px-2 py-1.5"
                    aria-label="Height"
                  />
                </div>
              </div>
            )}
          </>
        )}

        {(draft.type === 'text' || draft.type === 'compute') && (
          <>
            <div>
              <label htmlFor="prop-text-expression" className="block text-gray-500 mb-0.5">
                {draft.type === 'compute' ? 'Expression' : 'Text'}
              </label>
              <textarea
                id="prop-text-expression"
                value={draft.type === 'compute' ? (draft.expression ?? '') : (draft.text ?? '')}
                onChange={(e) =>
                  update(draft.type === 'compute' ? { expression: e.target.value } : { text: e.target.value })
                }
                className="w-full border border-gray-300 rounded px-2 py-1.5 min-h-[60px]"
                rows={2}
                aria-label={draft.type === 'compute' ? 'Expression' : 'Text'}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="prop-font-size" className="block text-gray-500 mb-0.5">Font Size</label>
                <input
                  id="prop-font-size"
                  type="number"
                  value={num(draft.fontSize)}
                  onChange={(e) => update({ fontSize: parseFloat(e.target.value) || 10 })}
                  className="w-full border border-gray-300 rounded px-2 py-1.5"
                  min={1}
                  aria-label="Font Size"
                />
              </div>
              <div>
                <label htmlFor="prop-alignment" className="block text-gray-500 mb-0.5">Alignment</label>
                <select
                  id="prop-alignment"
                  value={draft.alignment ?? 0}
                  onChange={(e) => update({ alignment: parseInt(e.target.value, 10) })}
                  className="w-full border border-gray-300 rounded px-2 py-1.5"
                  aria-label="Alignment"
                >
                  <option value={0}>ซ้าย</option>
                  <option value={1}>ขวา</option>
                  <option value={2}>กลาง</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="prop-font-face" className="block text-gray-500 mb-0.5">Font Face</label>
              <input
                id="prop-font-face"
                type="text"
                value={draft.fontFace ?? ''}
                onChange={(e) => update({ fontFace: e.target.value })}
                className="w-full border border-gray-300 rounded px-2 py-1.5"
                aria-label="Font Face"
              />
            </div>
          </>
        )}

        {draft.type === 'line' && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="prop-line-x1" className="block text-gray-500 mb-0.5">X1</label>
                <input
                  id="prop-line-x1"
                  type="number"
                  value={num(draft.x1)}
                  onChange={(e) => update({ x1: parseFloat(e.target.value) || 0 })}
                  className="w-full border border-gray-300 rounded px-2 py-1.5"
                  aria-label="X1"
                />
              </div>
              <div>
                <label htmlFor="prop-line-y1" className="block text-gray-500 mb-0.5">Y1</label>
                <input
                  id="prop-line-y1"
                  type="number"
                  value={num(draft.y1)}
                  onChange={(e) => update({ y1: parseFloat(e.target.value) || 0 })}
                  className="w-full border border-gray-300 rounded px-2 py-1.5"
                  aria-label="Y1"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="prop-line-x2" className="block text-gray-500 mb-0.5">X2</label>
                <input
                  id="prop-line-x2"
                  type="number"
                  value={num(draft.x2)}
                  onChange={(e) => update({ x2: parseFloat(e.target.value) || 0 })}
                  className="w-full border border-gray-300 rounded px-2 py-1.5"
                  aria-label="X2"
                />
              </div>
              <div>
                <label htmlFor="prop-line-y2" className="block text-gray-500 mb-0.5">Y2</label>
                <input
                  id="prop-line-y2"
                  type="number"
                  value={num(draft.y2)}
                  onChange={(e) => update({ y2: parseFloat(e.target.value) || 0 })}
                  className="w-full border border-gray-300 rounded px-2 py-1.5"
                  aria-label="Y2"
                />
              </div>
            </div>
            <div>
              <label htmlFor="prop-line-stroke-width" className="block text-gray-500 mb-0.5">Stroke Width</label>
              <input
                id="prop-line-stroke-width"
                type="number"
                value={num(draft.strokeWidth)}
                onChange={(e) => update({ strokeWidth: parseFloat(e.target.value) || 26 })}
                className="w-full border border-gray-300 rounded px-2 py-1.5"
                aria-label="Stroke Width"
              />
            </div>
          </div>
        )}

        {draft.type === 'rectangle' && (
          <div>
            <label htmlFor="prop-rect-stroke-width" className="block text-gray-500 mb-0.5">Stroke Width</label>
            <input
              id="prop-rect-stroke-width"
              type="number"
              value={num(draft.strokeWidth)}
              onChange={(e) => update({ strokeWidth: parseFloat(e.target.value) || 26 })}
              className="w-full border border-gray-300 rounded px-2 py-1.5"
              aria-label="Stroke Width"
            />
          </div>
        )}
      </div>

      <div className="flex gap-2 mt-4 pt-3 border-t">
        <button
          type="button"
          onClick={handleSave}
          className="flex-1 px-3 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 text-sm font-medium"
        >
          บันทึก
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="px-3 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 text-sm font-medium"
        >
          รีเซ็ต
        </button>
        <button
          type="button"
          onClick={handleClose}
          className="px-3 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 text-sm font-medium"
        >
          ปิด
        </button>
      </div>
    </div>
  );
};
