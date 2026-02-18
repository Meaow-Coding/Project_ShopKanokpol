import React, { useState, useRef, useEffect } from 'react';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { useEditorStore } from '../store/editorStore';
import { parseFrmFileViaApi } from '../services/api';
import {
  Undo2, Redo2, Plus, Copy, Trash2,
  Hand, LayoutTemplate, Eye, MousePointer2, Type, Minus, Square, Calculator,
  ZoomIn, ZoomOut, Save, Code2,
} from 'lucide-react';
import { VisibilityMenu } from './VisibilityMenu';
import { CopyCodeModal } from './CopyCodeModal';
import { objectToFrmCode } from '../services/generator';
import clsx from 'clsx';

interface ToolbarProps {
  onOpenSaveAs?: () => void;
}

export function Toolbar({ onOpenSaveAs }: ToolbarProps) {
  const { tool, setTool, deleteSelected, duplicateSelected, selectedIds, fileName, frmData, showCenterPoint, setShowCenterPoint, zoom, setZoom, getSelectedObject } = useEditorStore(
    useShallow((s) => ({
      tool: s.tool,
      setTool: s.setTool,
      deleteSelected: s.deleteSelected,
      duplicateSelected: s.duplicateSelected,
      selectedIds: s.selectedIds,
      fileName: s.fileName,
      frmData: s.frmData,
      showCenterPoint: s.showCenterPoint,
      setShowCenterPoint: s.setShowCenterPoint,
      zoom: s.zoom,
      setZoom: s.setZoom,
      getSelectedObject: s.getSelectedObject,
    }))
  );

  const ZOOM_MIN = 25;
  const ZOOM_MAX = 200;
  const ZOOM_STEP = 25;
  const ZOOM_PRESETS = [50, 75, 100, 125, 150, 175, 200];
  const [zoomDropdownOpen, setZoomDropdownOpen] = useState(false);
  const zoomDropdownRef = useRef(null);
  const [visibilityMenuOpen, setVisibilityMenuOpen] = useState(false);
  const visibilityAnchorRef = useRef(null);
  const [convertDropdownOpen, setConvertDropdownOpen] = useState(false);
  const convertDropdownRef = useRef(null);
  const [copyCodeModal, setCopyCodeModal] = useState({ open: false, title: '', code: '' });

  useEffect(() => {
    if (!zoomDropdownOpen) return;
    const close = (e: MouseEvent) => {
      if (zoomDropdownRef.current && !zoomDropdownRef.current.contains(e.target as Node)) {
        setZoomDropdownOpen(false);
      }
    };
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [zoomDropdownOpen]);

  const handleZoomIn = () => setZoom(Math.min(ZOOM_MAX, zoom + ZOOM_STEP));
  const handleZoomOut = () => setZoom(Math.max(ZOOM_MIN, zoom - ZOOM_STEP));
  const handleZoomPreset = (value: number) => {
    setZoom(value);
    setZoomDropdownOpen(false);
  };

  useEffect(() => {
    if (!convertDropdownOpen) return;
    const close = (e: MouseEvent) => {
      if (convertDropdownRef.current && !(convertDropdownRef.current as HTMLElement).contains(e.target as Node)) {
        setConvertDropdownOpen(false);
      }
    };
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [convertDropdownOpen]);

  const handleConvertObjectToCode = () => {
    setConvertDropdownOpen(false);
    const selected = getSelectedObject();
    if (!selected) return;
    const { obj, band } = selected;
    const code = objectToFrmCode(obj, band);
    setCopyCodeModal({
      open: true,
      title: `FRM Code: ${obj.type} (${obj.name})`,
      code: code.trim(),
    });
  };
  const { undo, redo, pastStates, futureStates } = useStore(
    useEditorStore.temporal,
    useShallow((s) => ({ undo: s.undo, redo: s.redo, pastStates: s.pastStates, futureStates: s.futureStates }))
  );

  const canUndo = pastStates.length > 0;
  const canRedo = futureStates.length > 0;
  const hasSelection = selectedIds.length > 0;

  const handleOpenFile = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.frm,.FRM';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      parseFrmFileViaApi(file).then((result) => {
        if (result.success) {
          useEditorStore.getState().setFile(result.frmData, result.originalFilePath, result.originalFileName);
        }
      });
    };
    input.click();
  };

  return (
    <div className="h-12 border-b bg-white flex items-center px-4 justify-between shadow-sm">
      {/* Left: Title & File */}
      <div className="flex items-center gap-4">
        <h1 className="font-bold text-lg bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          FRM Editor
        </h1>
        {fileName && (
          <span className="text-sm text-gray-600 truncate max-w-[200px]" title={fileName}>
            {fileName}
          </span>
        )}
        <button
          type="button"
          onClick={handleOpenFile}
          className="text-sm px-3 py-1.5 rounded border border-gray-200 text-gray-700 hover:bg-gray-50"
        >
          {frmData ? 'เปลี่ยนไฟล์' : 'เปิดไฟล์'}
        </button>
        {onOpenSaveAs && (
          <button
            type="button"
            onClick={onOpenSaveAs}
            disabled={!frmData}
            className="text-sm px-3 py-1.5 rounded border border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
            title="บันทึกเป็นไฟล์ .FRM"
          >
            <Save size={16} />
            บันทึกเป็น
          </button>
        )}
      </div>

      {/* Right: Tools */}
      <div className="flex items-center gap-2">
        {/* Undo/Redo */}
        <div className="flex items-center border-r pr-2 mr-2 gap-1">
          <button
            onClick={() => undo()}
            disabled={!canUndo}
            className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-50"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={18} />
          </button>
          <button
            onClick={() => redo()}
            disabled={!canRedo}
            className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-50"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 size={18} />
          </button>
        </div>

        {/* Tools: Select, Add Text, Line, Rect, Compute */}
        <div className="flex items-center gap-1 border-r pr-2 mr-2">
          <button
            type="button"
            onClick={() => setTool('select')}
            className={clsx(
              "flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors",
              tool === 'select' ? "bg-blue-100 text-blue-700" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
            )}
            title="เลือก/ย้าย"
          >
            <MousePointer2 size={16} />
            <span className="hidden sm:inline">เลือก</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('add_text')}
            disabled={!frmData}
            className={clsx(
              "flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors",
              tool === 'add_text' ? "bg-indigo-100 text-indigo-700" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            )}
            title="เพิ่มข้อความ (คลิกบนฟอร์ม)"
          >
            <Type size={16} />
            <span className="hidden sm:inline">ข้อความ</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('add_line')}
            disabled={!frmData}
            className={clsx(
              "flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors",
              tool === 'add_line' ? "bg-indigo-100 text-indigo-700" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            )}
            title="เพิ่มเส้น (คลิก 2 จุด)"
          >
            <Minus size={16} />
            <span className="hidden sm:inline">เส้น</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('add_rect')}
            disabled={!frmData}
            className={clsx(
              "flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors",
              tool === 'add_rect' ? "bg-indigo-100 text-indigo-700" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            )}
            title="เพิ่มสี่เหลี่ยม"
          >
            <Square size={16} />
            <span className="hidden sm:inline">สี่เหลี่ยม</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('add_compute')}
            disabled={!frmData}
            className={clsx(
              "flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors",
              tool === 'add_compute' ? "bg-indigo-100 text-indigo-700" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            )}
            title="เพิ่ม Compute (expression)"
          >
            <Calculator size={16} />
            <span className="hidden sm:inline">Compute</span>
          </button>
        </div>

        {/* Actions (Context Aware) */}
        <button
          type="button"
          onClick={duplicateSelected}
          disabled={!hasSelection}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 text-gray-700 rounded-md hover:bg-gray-50 disabled:opacity-50 text-sm font-medium"
          title="คัดลอก object ที่เลือก"
        >
          <Copy size={16} />
          คัดลอก
        </button>

        <button
          onClick={deleteSelected}
          disabled={!hasSelection}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-red-200 text-red-600 rounded-md hover:bg-red-50 disabled:opacity-50 text-sm font-medium"
        >
          <Trash2 size={16} />
          ลบ
        </button>

        <div className="w-px h-6 bg-gray-200 mx-2" />

        {/* Zoom */}
        <div className="flex items-center gap-1 border-r pr-2 mr-2" ref={zoomDropdownRef}>
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= ZOOM_MIN}
            className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-50"
            title="ซูมออก"
          >
            <ZoomOut size={18} />
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setZoomDropdownOpen(!zoomDropdownOpen)}
              className="min-w-[3.5rem] px-2 py-1.5 rounded hover:bg-gray-100 text-sm font-medium text-gray-700 flex items-center gap-0.5"
              title="เลือกซูม"
            >
              {zoom}%
              <span className={clsx('text-xs transition', zoomDropdownOpen && 'rotate-180')}>▼</span>
            </button>
            {zoomDropdownOpen && (
              <div className="absolute top-full left-0 mt-1 py-1 bg-white border border-gray-200 rounded shadow-lg z-50 min-w-[5rem]">
                {ZOOM_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleZoomPreset(p)}
                    className={clsx(
                      'w-full text-left px-3 py-1.5 text-sm',
                      zoom === p ? 'bg-indigo-50 text-indigo-700 font-medium' : 'hover:bg-gray-100 text-gray-700'
                    )}
                  >
                    {p}%
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= ZOOM_MAX}
            className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-50"
            title="ซูมเข้า"
          >
            <ZoomIn size={18} />
          </button>
        </div>

        {/* View Tools */}
        <button
          type="button"
          onClick={() => setTool(tool === 'pan' ? 'select' : 'pan')}
          className={clsx(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
            tool === 'pan' 
              ? "bg-blue-100 text-blue-700" 
              : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
          )}
        >
          <Hand size={16} />
          เลื่อน
        </button>

        <button
          onClick={() => setShowCenterPoint(!showCenterPoint)}
          className={clsx(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium",
            showCenterPoint ? "bg-amber-100 text-amber-800" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
          )}
          title="แสดง/ซ่อนจุดกึ่งกลางฟอร์ม"
        >
          <LayoutTemplate size={16} />
          จุดกึ่งกลาง
        </button>

        {/* Convert */}
        <div className="relative" ref={convertDropdownRef}>
          <button
            type="button"
            onClick={() => setConvertDropdownOpen(!convertDropdownOpen)}
            className={clsx(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium',
              convertDropdownOpen
                ? 'bg-blue-100 text-blue-700'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            )}
            title="แปลงเป็น Code"
          >
            <Code2 size={16} />
            แปลง
          </button>
          {convertDropdownOpen && (
            <div className="absolute top-full right-0 mt-1 py-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[180px]">
              <button
                type="button"
                onClick={handleConvertObjectToCode}
                disabled={selectedIds.length !== 1}
                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed text-gray-700"
              >
                แปลง Object เป็น Code
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            ref={visibilityAnchorRef}
            type="button"
            onClick={() => setVisibilityMenuOpen(!visibilityMenuOpen)}
            className={clsx(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium',
              visibilityMenuOpen
                ? 'bg-blue-100 text-blue-700'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            )}
            title="แสดง/ซ่อน object ตาม band และประเภท"
          >
            <Eye size={16} />
            มุมมอง
          </button>
          <VisibilityMenu
            isOpen={visibilityMenuOpen}
            onClose={() => setVisibilityMenuOpen(false)}
            anchorRef={visibilityAnchorRef}
          />
        </div>
      </div>

      <CopyCodeModal
        isOpen={copyCodeModal.open}
        onClose={() => setCopyCodeModal((s) => ({ ...s, open: false }))}
        title={copyCodeModal.title}
        code={copyCodeModal.code}
      />
    </div>
  );
}
