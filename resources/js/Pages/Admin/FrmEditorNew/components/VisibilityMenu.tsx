import React, { useRef, useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useEditorStore } from '../store/editorStore';
import type { FrmBandName } from '../store/editorStore';
import type { FrmObjectType } from '../types/frm';
const BAND_LABELS: Record<string, string> = {
  header: 'Header',
  detail: 'Detail',
  footer: 'Footer',
  foreground: 'Foreground',
  summary: 'Summary',
};

const TYPE_LABELS: Record<FrmObjectType, string> = {
  text: 'ข้อความ',
  line: 'เส้น',
  compute: 'Compute',
  rectangle: 'สี่เหลี่ยม',
};

const BANDS: FrmBandName[] = ['header', 'detail', 'footer', 'foreground'];
const TYPES: FrmObjectType[] = ['text', 'line', 'compute', 'rectangle'];

interface VisibilityMenuProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRef: { current: HTMLElement | null };
}

export function VisibilityMenu({ isOpen, onClose, anchorRef }: VisibilityMenuProps) {
  const menuRef = useRef(null);
  const {
    bandVisibility,
    setBandTypeVisible,
    setBandAllVisible,
    setAllVisibility,
    isObjectTypeVisible,
  } = useEditorStore(
    useShallow((s) => ({
      bandVisibility: s.bandVisibility,
      setBandTypeVisible: s.setBandTypeVisible,
      setBandAllVisible: s.setBandAllVisible,
      setAllVisibility: s.setAllVisibility,
      isObjectTypeVisible: s.isObjectTypeVisible,
    }))
  );

  useEffect(() => {
    if (!isOpen) return;
    const close = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current?.contains(target) ||
        anchorRef.current?.contains(target)
      ) return;
      onClose();
    };
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [isOpen, onClose, anchorRef]);

  if (!isOpen) return null;

  return (
    <div
      ref={menuRef}
      className="absolute top-full right-0 mt-1 py-2 bg-white border border-gray-200 rounded-lg shadow-xl z-50 min-w-[200px]"
    >
      <div className="px-3 py-1.5 border-b border-gray-100 flex gap-2">
        <button
          type="button"
          onClick={() => setAllVisibility(true)}
          className="text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700"
        >
          แสดงทั้งหมด
        </button>
        <button
          type="button"
          onClick={() => setAllVisibility(false)}
          className="text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700"
        >
          ซ่อนทั้งหมด
        </button>
      </div>
      <div className="px-2 max-h-64 overflow-y-auto">
        {BANDS.map((band) => (
          <div key={band} className="py-1.5">
            <div className="flex items-center justify-between gap-2 px-2 py-0.5">
              <span className="text-xs font-medium text-gray-600">
                {BAND_LABELS[band] ?? band}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setBandAllVisible(band, true)}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-green-50 text-green-700 hover:bg-green-100"
                >
                  แสดง
                </button>
                <button
                  type="button"
                  onClick={() => setBandAllVisible(band, false)}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-red-50 text-red-700 hover:bg-red-100"
                >
                  ซ่อน
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 pl-2">
              {TYPES.map((type) => {
                const visible = isObjectTypeVisible(band, type);
                return (
                  <label
                    key={type}
                    className="flex items-center gap-1.5 cursor-pointer text-sm text-gray-700"
                  >
                    <input
                      type="checkbox"
                      checked={visible}
                      onChange={(e) => setBandTypeVisible(band, type, e.target.checked)}
                      className="rounded border-gray-300"
                    />
                    {TYPE_LABELS[type]}
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
