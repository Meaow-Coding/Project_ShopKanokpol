import React, { useRef, useEffect } from 'react';
import { useEditorStore } from '../store/editorStore';
import { FrmObject } from '../types/frm';

export const Canvas: React.FC = () => {
  const { frmData, zoom, pan, tool, selectObject, updateObject } = useEditorStore();
  const svgRef = useRef<SVGSVGElement>(null);

  // Constants
  const BASE_SCALE = 0.05;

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

  const renderObject = (obj: FrmObject) => {
    const x = (obj.x || 0) * BASE_SCALE;
    const y = (obj.y || 0) * BASE_SCALE;
    
    switch (obj.type) {
      case 'text':
      case 'compute':
        return (
          <text
            key={obj._uniqueId}
            x={x}
            y={y}
            fontSize={(obj.fontSize || 10) * 1.33} // Approx pt to px
            fontFamily={obj.fontFace}
            fill="black"
            cursor="pointer"
            onClick={(e) => {
              e.stopPropagation();
              selectObject(obj._uniqueId || null, e.shiftKey);
            }}
          >
            {obj.text || obj.name}
          </text>
        );
      case 'line':
        return (
          <line
            key={obj._uniqueId}
            x1={(obj.x1 || 0) * BASE_SCALE}
            y1={(obj.y1 || 0) * BASE_SCALE}
            x2={(obj.x2 || 0) * BASE_SCALE}
            y2={(obj.y2 || 0) * BASE_SCALE}
            stroke="black"
            strokeWidth={(obj.strokeWidth || 26) / 26}
            cursor="pointer"
            onClick={(e) => {
              e.stopPropagation();
              selectObject(obj._uniqueId || null, e.shiftKey);
            }}
          />
        );
      case 'rectangle':
        return (
          <rect
            key={obj._uniqueId}
            x={x}
            y={y}
            width={(obj.width || 0) * BASE_SCALE}
            height={(obj.height || 0) * BASE_SCALE}
            fill="none"
            stroke="black"
            strokeWidth={(obj.strokeWidth || 26) / 26}
            cursor="pointer"
            onClick={(e) => {
              e.stopPropagation();
              selectObject(obj._uniqueId || null, e.shiftKey);
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex-1 overflow-auto bg-gray-100 relative">
      <div 
        className="absolute inset-0 flex items-center justify-center p-8"
        style={{
          transform: `scale(${zoom / 100}) translate(${pan.x}px, ${pan.y}px)`,
          transformOrigin: 'center center',
          transition: 'transform 0.1s ease-out'
        }}
      >
        <svg
          ref={svgRef}
          width="210mm" // A4 width
          height="297mm" // A4 height
          viewBox={`0 0 ${21000 * BASE_SCALE} ${29700 * BASE_SCALE}`}
          className="bg-white shadow-lg"
          onClick={() => selectObject(null)}
        >
          {/* Render Bands */}
          {Object.entries(frmData.bands).map(([bandName, band]) => (
            <g key={bandName}>
              {/* Band objects */}
              {band.objects.map(obj => renderObject(obj))}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
};
