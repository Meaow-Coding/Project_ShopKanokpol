import React, { useRef, useEffect, useCallback, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  useEditorStore,
  getBandAtFrmY,
  createDefaultFrmObject,
  createDefaultLine,
} from '../store/editorStore';
import { FrmObject, FrmBand, FrmData } from '../types/frm';
import clsx from 'clsx';

const BASE_SCALE = 0.05;
const A4_WIDTH = 21000;
const A4_HEIGHT = 29700;
const NUDGE_STEP = 100; // FRM units per arrow key
const ZOOM_MIN = 25;
const ZOOM_MAX = 200;
const ZOOM_WHEEL_STEP = 10;

type DragState = {
  id: string;
  startFrmX: number;
  startFrmY: number;
  startX: number;
  startY: number;
  startX1?: number;
  startY1?: number;
  startX2?: number;
  startY2?: number;
};

type PanDragState = {
  startClientX: number;
  startClientY: number;
  startPanX: number;
  startPanY: number;
};

export function Canvas() {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const didDragRef = useRef(false);
  const [dragState, setDragState] = useState(null as DragState | null);
  const [panDragState, setPanDragState] = useState(null as PanDragState | null);
  const [lineFirstPoint, setLineFirstPoint] = useState(null as { x1: number; y1: number } | null);

  const {
    frmData,
    zoom,
    pan,
    selectedIds,
    selectObject,
    showCenterPoint,
    tool,
    updateObject,
    deleteSelected,
    nudgeObject,
    addObject,
    setPan,
    setZoom,
    isObjectTypeVisible,
  } = useEditorStore(
    useShallow((s) => ({
      frmData: s.frmData,
      zoom: s.zoom,
      pan: s.pan,
      selectedIds: s.selectedIds,
      selectObject: s.selectObject,
      showCenterPoint: s.showCenterPoint,
      tool: s.tool,
      updateObject: s.updateObject,
      deleteSelected: s.deleteSelected,
      nudgeObject: s.nudgeObject,
      addObject: s.addObject,
      setPan: s.setPan,
      setZoom: s.setZoom,
      isObjectTypeVisible: s.isObjectTypeVisible,
    }))
  );

  const clientToFrm = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current as SVGSVGElement | null;
    if (!svg) return { frmX: 0, frmY: 0 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { frmX: 0, frmY: 0 };
    const svgPt = pt.matrixTransform(ctm.inverse());
    return {
      frmX: svgPt.x / BASE_SCALE,
      frmY: svgPt.y / BASE_SCALE,
    };
  }, []);

  // Ctrl+Wheel: Zoom
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const delta = e.deltaY > 0 ? -ZOOM_WHEEL_STEP : ZOOM_WHEEL_STEP;
      const next = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, useEditorStore.getState().zoom + delta));
      setZoom(next);
    };
    const el = containerRef.current as HTMLDivElement | null;
    if (!el) return;
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [setZoom]);

  // Keyboard: Escape, Delete/Backspace, Arrow keys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (tool === 'add_line' && lineFirstPoint) {
          setLineFirstPoint(null);
        } else {
          selectObject(null);
        }
        return;
      }
      if (selectedIds.length === 0) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelected();
        return;
      }
      const step = e.shiftKey ? NUDGE_STEP * 5 : NUDGE_STEP;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step;
      else if (e.key === 'ArrowDown') dy = step;
      if (dx !== 0 || dy !== 0) {
        e.preventDefault();
        selectedIds.forEach((id) => nudgeObject(id, dx, dy));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectObject, selectedIds, deleteSelected, nudgeObject, tool, lineFirstPoint]);

  // Drag: window mousemove/mouseup
  useEffect(() => {
    if (!dragState) return;
    const onMove = (e: MouseEvent) => {
      didDragRef.current = true;
      const { frmX, frmY } = clientToFrm(e.clientX, e.clientY);
      const dx = frmX - dragState.startFrmX;
      const dy = frmY - dragState.startFrmY;
      if (dragState.startX1 !== undefined) {
        updateObject(dragState.id, {
          x1: dragState.startX1 + dx,
          y1: dragState.startY1! + dy,
          x2: dragState.startX2! + dx,
          y2: dragState.startY2! + dy,
        });
      } else {
        updateObject(dragState.id, {
          x: dragState.startX + dx,
          y: dragState.startY + dy,
        });
      }
    };
    const onUp = () => {
      setDragState(null);
      setTimeout(() => { didDragRef.current = false; }, 0);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [dragState, updateObject, clientToFrm]);

  // Pan: ลากเมาส์เลื่อน canvas เมื่อ tool = pan
  useEffect(() => {
    if (!panDragState) return;
    const onMove = (e: MouseEvent) => {
      setPan({
        x: panDragState.startPanX + (e.clientX - panDragState.startClientX),
        y: panDragState.startPanY + (e.clientY - panDragState.startClientY),
      });
    };
    const onUp = () => setPanDragState(null);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [panDragState, setPan]);

  // เคลียร์จุดแรกของเส้นเมื่อสลับเครื่องมือ
  useEffect(() => {
    if (tool !== 'add_line') setLineFirstPoint(null);
  }, [tool]);

  const isSelected = useCallback(
    (id: string | undefined) => id != null && selectedIds.includes(id),
    [selectedIds]
  );

  if (!frmData) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        <div className="text-center">
          <p className="text-xl font-medium">ไม่มีไฟล์ที่เปิดอยู่</p>
          <p className="text-sm">กรุณาเปิดไฟล์ .FRM เพื่อเริ่มต้น</p>
        </div>
      </div>
    );
  }

  const meta = frmData.metadata;
  const marginTop = (meta.marginTop ?? 0) * BASE_SCALE;
  const marginLeft = (meta.marginLeft ?? 0) * BASE_SCALE;
  const headerH = (meta.headerHeight ?? 0) * BASE_SCALE;
  const detailH = (meta.detailHeight ?? 0) * BASE_SCALE;
  const footerH = (meta.footerHeight ?? 0) * BASE_SCALE;
  const formW = A4_WIDTH * BASE_SCALE;
  const formH = A4_HEIGHT * BASE_SCALE;

  // Band divider Y positions (in svg pixel space)
  const yHeaderBottom = marginTop + headerH;
  const yDetailBottom = yHeaderBottom + detailH;
  const yFooterBottom = yDetailBottom + footerH;

  const startDrag = useCallback(
    (e: { clientX: number; clientY: number; preventDefault(): void; stopPropagation(): void; button: number }, obj: FrmObject) => {
      if (tool !== 'select' || !isSelected(obj._uniqueId)) return;
      e.preventDefault();
      e.stopPropagation();
      const { frmX, frmY } = clientToFrm(e.clientX, e.clientY);
      setDragState({
        id: obj._uniqueId!,
        startFrmX: frmX,
        startFrmY: frmY,
        startX: obj.x ?? 0,
        startY: obj.y ?? 0,
        startX1: obj.x1,
        startY1: obj.y1,
        startX2: obj.x2,
        startY2: obj.y2,
      });
    },
    [tool, isSelected, clientToFrm]
  );

  const handleCanvasPanStart = useCallback(
    (e: { button: number; clientX: number; clientY: number }) => {
      if (e.button !== 0 || tool !== 'pan' || !frmData) return;
      setPanDragState({
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
      });
    },
    [tool, frmData, pan.x, pan.y]
  );

  const handleCanvasClick = useCallback(
    (e: { clientX: number; clientY: number }) => {
      if (didDragRef.current) return;
      const isAddMode =
        tool === 'add_text' ||
        tool === 'add_line' ||
        tool === 'add_rect' ||
        tool === 'add_compute';
      if (isAddMode && frmData) {
        const { frmX, frmY } = clientToFrm(e.clientX, e.clientY);
        const band = getBandAtFrmY(frmData.metadata, frmY);
        if (tool === 'add_line') {
          if (lineFirstPoint) {
            const line = createDefaultLine(band, lineFirstPoint.x1, lineFirstPoint.y1, frmX, frmY);
            addObject(line);
            selectObject(line._uniqueId ?? null);
            setLineFirstPoint(null);
          } else {
            setLineFirstPoint({ x1: frmX, y1: frmY });
          }
        } else {
          const type =
            tool === 'add_text' ? 'text' : tool === 'add_rect' ? 'rectangle' : 'compute';
          const obj = createDefaultFrmObject(type, band, frmX, frmY);
          addObject(obj);
          selectObject(obj._uniqueId ?? null);
        }
        return;
      }
      if (tool !== 'pan') selectObject(null);
    },
    [
      tool,
      selectObject,
      frmData,
      clientToFrm,
      addObject,
      lineFirstPoint,
      setLineFirstPoint,
    ]
  );

  const renderObject = (obj: FrmObject) => {
    const x = (obj.x || 0) * BASE_SCALE;
    const y = (obj.y || 0) * BASE_SCALE;
    const selected = isSelected(obj._uniqueId);

    const commonProps = {
      cursor: dragState?.id === obj._uniqueId ? 'grabbing' : tool === 'pan' ? 'grab' : 'pointer',
      onClick: (e: { stopPropagation(): void; shiftKey: boolean }) => {
        e.stopPropagation();
        if (tool === 'pan') return;
        selectObject(obj._uniqueId ?? null, e.shiftKey);
      },
      onMouseDown: (e: { button: number; clientX: number; clientY: number; preventDefault(): void; stopPropagation(): void }) => {
        if (e.button !== 0) return;
        startDrag(e, obj);
      },
    };

    switch (obj.type) {
      case 'text':
      case 'compute':
        return (
          <g key={obj._uniqueId}>
            {selected && (
              <rect
                x={x - 2}
                y={y - (obj.fontSize || 10) * 1.33}
                width={((obj.width || 0) * BASE_SCALE) + 4 || 80}
                height={((obj.height || 0) * BASE_SCALE) + 4 || 16}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2"
                strokeDasharray="4,2"
              />
            )}
            <text
              x={x}
              y={y}
              fontSize={(obj.fontSize || 10) * 1.33}
              fontFamily={obj.fontFace || 'sans-serif'}
              fill="black"
              {...commonProps}
            >
              {obj.text ?? obj.name ?? ''}
            </text>
          </g>
        );
      case 'line':
        return (
          <g key={obj._uniqueId}>
            {selected && (
              <line
                x1={(obj.x1 || 0) * BASE_SCALE}
                y1={(obj.y1 || 0) * BASE_SCALE}
                x2={(obj.x2 || 0) * BASE_SCALE}
                y2={(obj.y2 || 0) * BASE_SCALE}
                stroke="#3b82f6"
                strokeWidth={((obj.strokeWidth || 26) / 26) + 2}
                strokeDasharray="4,2"
                opacity={0.8}
              />
            )}
            <line
              x1={(obj.x1 || 0) * BASE_SCALE}
              y1={(obj.y1 || 0) * BASE_SCALE}
              x2={(obj.x2 || 0) * BASE_SCALE}
              y2={(obj.y2 || 0) * BASE_SCALE}
              stroke="black"
              strokeWidth={(obj.strokeWidth || 26) / 26}
              {...commonProps}
            />
          </g>
        );
      case 'rectangle':
        return (
          <g key={obj._uniqueId}>
            {selected && (
              <rect
                x={x - 2}
                y={y - 2}
                width={(obj.width || 0) * BASE_SCALE + 4}
                height={(obj.height || 0) * BASE_SCALE + 4}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2"
                strokeDasharray="4,2"
              />
            )}
            <rect
              x={x}
              y={y}
              width={(obj.width || 0) * BASE_SCALE}
              height={(obj.height || 0) * BASE_SCALE}
              fill="none"
              stroke="black"
              strokeWidth={(obj.strokeWidth || 26) / 26}
              {...commonProps}
            />
          </g>
        );
      default:
        return null;
    }
  };

  return (
    <div
      ref={containerRef}
      className={clsx(
        'flex-1 overflow-auto bg-gray-200',
        tool === 'pan' && (panDragState ? 'cursor-grabbing' : 'cursor-grab')
      )}
      onClick={handleCanvasClick}
      onMouseDown={handleCanvasPanStart}
    >
      <div
        className="flex items-start justify-center p-6 min-h-full"
        style={{
          transform: `scale(${zoom / 100}) translate(${pan.x}px, ${pan.y}px)`,
          transformOrigin: '0 0',
        }}
      >
        <svg
          ref={svgRef}
          width={formW}
          height={formH}
          viewBox={`0 0 ${formW} ${formH}`}
          className="bg-white shadow-xl flex-shrink-0"
          style={{ minWidth: formW, minHeight: formH }}
        >
          {/* A4 paper background */}
          <rect
            x={0}
            y={0}
            width={formW}
            height={formH}
            fill="white"
            filter="drop-shadow(0 4px 6px rgba(0,0,0,0.1))"
          />
          {/* Content area (margin) */}
          <rect
            x={marginLeft}
            y={marginTop}
            width={formW - marginLeft}
            height={formH - marginTop}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="1"
            strokeDasharray="2,2"
          />
          {/* Band divider lines */}
          <line
            x1={marginLeft}
            y1={yHeaderBottom}
            x2={formW}
            y2={yHeaderBottom}
            stroke="#9ca3af"
            strokeWidth="1"
            strokeDasharray="4,4"
          />
          <line
            x1={marginLeft}
            y1={yDetailBottom}
            x2={formW}
            y2={yDetailBottom}
            stroke="#9ca3af"
            strokeWidth="1"
            strokeDasharray="4,4"
          />
          <line
            x1={marginLeft}
            y1={yFooterBottom}
            x2={formW}
            y2={yFooterBottom}
            stroke="#9ca3af"
            strokeWidth="1"
            strokeDasharray="4,4"
          />
          {/* Center point */}
          {showCenterPoint && (
            <circle
              cx={formW / 2}
              cy={formH / 2}
              r={6}
              fill="red"
              opacity={0.6}
            />
          )}
          {/* Line first point (เมื่อกำลังวาดเส้น) */}
          {tool === 'add_line' && lineFirstPoint && (
            <circle
              cx={lineFirstPoint.x1 * BASE_SCALE}
              cy={lineFirstPoint.y1 * BASE_SCALE}
              r={8}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2"
              strokeDasharray="4,2"
            />
          )}
          {/* Objects by band (filter ตาม bandVisibility) */}
          {(Object.entries(frmData.bands) as [keyof FrmData['bands'], FrmBand][]).map(
            ([bandName, band]) =>
              band ? (
                <g key={bandName}>
                  {band.objects
                    .filter((obj) => isObjectTypeVisible(bandName as keyof FrmData['bands'], obj.type))
                    .map((obj) => renderObject(obj))}
                </g>
              ) : null
          )}
        </svg>
      </div>
    </div>
  );
};
