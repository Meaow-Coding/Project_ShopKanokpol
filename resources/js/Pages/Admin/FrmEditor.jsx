import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

// Constants
const FIXED_CANVAS_SIZE = 60000;
const BASE_SCALE = 0.05; // 1 FRM unit = 0.05 pixels
const STROKE_SCALE = 1 / 26; // Stroke width: 26 FRM units = 1px
const A4_WIDTH_UNITS = 21000; // ~210mm
const A4_HEIGHT_UNITS = 29700; // ~297mm
const MIN_BAND_HEIGHT_UNITS = 1000; // ขั้นต่ำ 1cm (1000 units = 10mm)

// Form Type Definitions
const FORM_TYPES = {
    'a4-portrait': { width: 21000, height: 29700, name: 'A4 แนวตั้ง', orientation: 'portrait' },
    'half-a4': { width: 21000, height: 14850, name: 'ครึ่ง A4 แนวตั้ง', orientation: 'portrait' },
    'pos-80': { width: 8000, height: 29700, name: 'POS 80มิล', orientation: 'portrait' }
};

// EditorPane Component for Split View
const EditorPane = React.memo(({
    frmData,
    fileName,
    isLoading,
    side,
    onFileDrop,
    onCopyToOtherSide,
    otherSideData,
    layout,
    zoomLevel,
    fontScale,
    textMarginTop,
    detailRowHeight,
    detailRows,
    bandVisibility,
    layoutVisibility,
    showCenterPoint,
    panMode,
    selectedId,
    setSelectedId,
    dragState,
    setDragState,
    panState,
    setPanState,
    editingObject,
    setEditingObject,
    resizeState,
    setResizeState,
    bandHeights,
    setBandHeights,
    currentBand,
    setCurrentBand,
    renderObject,
    renderResizeHandles,
    formType
}) => {
    const containerRef = useRef(null);
    const svgRef = useRef(null);
    
    // Calculate band offsets for this pane
    // Use bandHeights from frmData.metadata for this specific pane, not the shared prop
    const paneBandHeights = useMemo(() => {
        if (frmData?.metadata) {
            return {
                header: frmData.metadata.headerHeight || 0,
                detail: frmData.metadata.detailHeight || 0,
                footer: frmData.metadata.footerHeight || 0
            };
        }
        return bandHeights; // Fallback to prop
    }, [frmData?.metadata, bandHeights]);
    
    const paneDetailRowHeight = useMemo(() => {
        // ใช้ detailRowHeight จาก metadata ถ้ามี ถ้าไม่มีให้ใช้ detailRowHeight จาก state
        // ไม่ใช้ detailHeight เพราะ detailHeight เป็น band height ไม่ใช่ row spacing
        return frmData?.metadata?.detailRowHeight || detailRowHeight;
    }, [frmData?.metadata?.detailRowHeight, detailRowHeight]);
    
    const bandOffsets = useMemo(() => {
        const headerHeight = paneBandHeights.header * BASE_SCALE;
        const footerHeight = paneBandHeights.footer * BASE_SCALE;
        
        const rawMarginTop = frmData?.metadata?.marginTop || 0;
        const rawMarginLeft = frmData?.metadata?.marginLeft || 0;
        const marginTop = rawMarginTop * BASE_SCALE;
        const marginLeft = rawMarginLeft * BASE_SCALE;
        
        // Calculate total detail rows height using detailRowHeight from this pane's metadata
        const totalDetailRowsHeight = (paneDetailRowHeight * BASE_SCALE) * detailRows;
        
        // Calculate detail top first (ชิด header bottom โดยตรง)
        const detailTop = layout.formTop + marginTop + headerHeight;
        
        // Footer position calculation
        let footerTop;
        // Footer position calculation - ไม่ปรับตาม formType (แสดงผลปกติ)
        // Footer should start after all detail rows (ใช้ marginTop จาก .frm)
        footerTop = layout.formTop + marginTop + headerHeight + totalDetailRowsHeight;
        
        // Foreground band overlays on ALL bands (header, detail, footer), so use form top + margin
        const foregroundTop = layout.formTop + marginTop;
        
        return {
            header: { top: layout.formTop + marginTop, left: layout.formLeft + marginLeft },
            detail: { top: detailTop, left: layout.formLeft + marginLeft },
            footer: { top: footerTop, left: layout.formLeft + marginLeft },
            foreground: { top: foregroundTop, left: layout.formLeft + marginLeft }
        };
    }, [paneBandHeights, detailRows, paneDetailRowHeight, frmData, layout]);
    
    return (
        <div className="h-full flex flex-col">
            {/* Pane Header */}
            <div className="bg-gray-100 border-b px-3 py-1 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-gray-600">
                        {side === 'left' ? '📄 ฟอร์มซ้าย' : '📄 ฟอร์มขวา'}
                    </span>
                    {fileName && (
                        <span className="text-xs text-gray-500">{fileName}</span>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    {frmData && !isLoading && (
                        <label className="cursor-pointer text-xs px-2 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600" title="เปลี่ยนไฟล์">
                            <input 
                                type="file" 
                                accept=".frm" 
                                onChange={(e) => {
                                    const file = e.target.files[0];
                                    if (file) onFileDrop(file);
                                }}
                                className="hidden"
                            />
                            🔄 เปลี่ยน
                        </label>
                    )}
                    {!frmData && !isLoading && (
                        <label className="cursor-pointer text-xs px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600">
                            <input 
                                type="file" 
                                accept=".frm" 
                                onChange={(e) => {
                                    const file = e.target.files[0];
                                    if (file) onFileDrop(file);
                                }}
                                className="hidden"
                            />
                            📁 เลือกไฟล์
                        </label>
                    )}
                </div>
            </div>
            
            {/* Pane Content */}
            <div 
                ref={containerRef}
                className="flex-1 overflow-auto relative cursor-default"
                style={{ cursor: panMode ? 'grab' : 'default' }}
                onMouseDown={(e) => {
                    if (panMode) {
                        setPanState({ 
                            startX: e.clientX, 
                            startY: e.clientY, 
                            scrollLeft: containerRef.current.scrollLeft, 
                            scrollTop: containerRef.current.scrollTop,
                            containerRef: containerRef.current,
                            side: side
                        });
                    }
                }}
            >
                {/* Skeleton Loading */}
                {isLoading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                        <div className="text-center space-y-4">
                            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto"></div>
                            <div className="space-y-2">
                                <div className="h-4 bg-gray-300 rounded w-48 mx-auto animate-pulse"></div>
                                <div className="h-3 bg-gray-200 rounded w-32 mx-auto animate-pulse"></div>
                            </div>
                        </div>
                    </div>
                )}
                
                {/* Empty State */}
                {!frmData && !isLoading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
                        <div className="text-center space-y-4">
                            <div className="text-gray-400 text-4xl">📄</div>
                            <div className="space-y-2">
                                <h3 className="text-lg font-semibold text-gray-600">ไม่มีฟอร์ม</h3>
                                <p className="text-sm text-gray-500">กรุณาเลือกไฟล์ .FRM</p>
                            </div>
                        </div>
                    </div>
                )}
                
                {/* FRM Content */}
                {frmData && (
                    <svg
                        ref={svgRef}
                        width={layout.canvasWidthPx}
                        height={layout.canvasHeightPx}
                        style={{ 
                            transform: `scale(${zoomLevel / 100})`, 
                            transformOrigin: 'top left',
                            backgroundColor: '#e5e7eb'
                        }}
                        onClick={() => setSelectedId(null)}
                    >
                        {/* Form Paper Background */}
                        <rect
                            x={layout.formLeft}
                            y={layout.formTop}
                            width={layout.formWidthPx}
                            height={layout.formHeightPx}
                            fill="white"
                            filter="drop-shadow(0 4px 6px rgba(0,0,0,0.1))"
                        />
                        
                        {/* Form Boundary Highlight (when divider exceeds boundary) */}
                        {formType && FORM_TYPES[formType]?.width && FORM_TYPES[formType]?.height && (
                            <rect
                                x={layout.formLeft}
                                y={layout.formTop}
                                width={layout.formWidthPx}
                                height={layout.formHeightPx}
                                fill="none"
                                stroke="#ef4444"
                                strokeWidth="2"
                                strokeDasharray="5,5"
                                opacity={dividerDrag === 'footer' ? 0.8 : 0}
                                className="transition-opacity duration-200"
                            />
                        )}
                        
                        {/* Center Point */}
                        {showCenterPoint && (
                            <circle
                                cx={layout.formLeft + layout.formWidthPx / 2}
                                cy={layout.formTop + layout.formHeightPx / 2}
                                r="8"
                                fill="red"
                                opacity="0.7"
                            />
                        )}
                        
                        {/* Render Objects */}
                        {Object.keys(frmData.bands).map(bandName => {
                            const band = frmData.bands[bandName];
                            if (!band || !band.objects) return null;
                            
                            // Filter objects by bandVisibility
                            const visibleObjects = band.objects.filter(obj => bandVisibility[bandName]?.[obj.type] !== false);
                            
                            return visibleObjects.map((obj, objIndex) => {
                                // Foreground band overlays on ALL bands (header, detail, footer), render once
                                if (bandName === 'foreground') {
                                    const uniqueId = `${side}_${bandName}_${obj.name || obj.type}_${objIndex}`;
                                    // Use foreground band offsets (starts from A4 top + margin, overlays all bands)
                                    return renderObject(obj, bandName, 0, uniqueId, bandOffsets.foreground, bandVisibility[bandName], layoutVisibility[bandName], selectedId, setSelectedId, editingObject, setEditingObject, dragState, resizeState, fontScale, textMarginTop, paneDetailRowHeight, side, svgRef, panMode, bandOffsets, layoutVisibility, frmData);
                                }
                                // Render detail rows
                                else if (bandName === 'detail' && detailRows > 0) {
                                    return Array.from({ length: detailRows }).map((_, rowIndex) => {
                                        const uniqueId = `${side}_${bandName}_${obj.name || obj.type}_${objIndex}_${rowIndex}`;
                                        return renderObject(obj, bandName, rowIndex, uniqueId, bandOffsets[bandName], bandVisibility[bandName], layoutVisibility[bandName], selectedId, setSelectedId, editingObject, setEditingObject, dragState, resizeState, fontScale, textMarginTop, paneDetailRowHeight, side, svgRef, panMode, bandOffsets, layoutVisibility, frmData);
                                    });
                                } else {
                                    const uniqueId = `${side}_${bandName}_${obj.name || obj.type}_${objIndex}_0`;
                                    return renderObject(obj, bandName, 0, uniqueId, bandOffsets[bandName], bandVisibility[bandName], layoutVisibility[bandName], selectedId, setSelectedId, editingObject, setEditingObject, dragState, resizeState, fontScale, textMarginTop, paneDetailRowHeight, side, svgRef, panMode, bandOffsets, layoutVisibility, frmData);
                                }
                            });
                        })}
                    </svg>
                )}
            </div>
            
            {/* Copy Button (when object selected and other side has data) */}
            {selectedId && otherSideData && (
                <div className="absolute bottom-4 right-4 z-20">
                    <button
                        onClick={() => onCopyToOtherSide(selectedId)}
                        className="px-3 py-2 bg-green-500 text-white rounded shadow-lg hover:bg-green-600 text-sm font-medium"
                        title={`คัดลอกไปยัง${side === 'left' ? 'ขวา' : 'ซ้าย'}`}
                    >
                        📋 คัดลอกไป{side === 'left' ? 'ขวา' : 'ซ้าย'}
                    </button>
                </div>
            )}
        </div>
    );
});

EditorPane.displayName = 'EditorPane';

export default function FrmEditor() {
    const { auth } = usePage().props;
    const isAdmin = auth?.user?.role === 'admin';

    // Data State
    const [frmData, setFrmData] = useState(null); // Structure: { metadata, bands: { header, detail, footer } }
    const [originalFileName, setOriginalFileName] = useState(''); // ชื่อไฟล์เดิม
    const [originalFilePath, setOriginalFilePath] = useState(''); // Path ไฟล์เดิม
    const [isLoading, setIsLoading] = useState(false); // Loading state สำหรับ skeleton
    
    // Split View State
    const [splitMode, setSplitMode] = useState(false); // true = split view, false = single view
    const [leftFrmData, setLeftFrmData] = useState(null);
    const [rightFrmData, setRightFrmData] = useState(null);
    const [leftFileName, setLeftFileName] = useState('');
    const [rightFileName, setRightFileName] = useState('');
    const [leftIsLoading, setLeftIsLoading] = useState(false);
    const [rightIsLoading, setRightIsLoading] = useState(false);
    const [splitDividerPosition, setSplitDividerPosition] = useState(50); // Percentage (0-100)
    const [splitDividerDragging, setSplitDividerDragging] = useState(false);
    
    // UI State
    const [zoomLevel, setZoomLevel] = useState(100); // 100%
    const [fontScale, setFontScale] = useState(1.2); // Font Scale Multiplier (Default 1.2)
    const [textMarginTop, setTextMarginTop] = useState(6); // Adjust Text Top Margin (0-20px, Default 6px)
    const [detailRowHeight, setDetailRowHeight] = useState(500); // Detail Row Spacing in units (Default 500)
    const [panMode, setPanMode] = useState(false);
    const [detailRows, setDetailRows] = useState(23); // Number of detail rows to simulate (Default 23)
    const [formType, setFormType] = useState('a4-portrait'); // ประเภทฟอร์ม: default เป็น A4 แนวตั้ง
    const [visibilitySelectedBand, setVisibilitySelectedBand] = useState('header'); // Band ที่เลือกสำหรับ visibility dropdown
    const [visibilitySelectedObjectType, setVisibilitySelectedObjectType] = useState('text'); // Object type ที่เลือกสำหรับ visibility dropdown
    const [currentBand, setCurrentBand] = useState('header'); // Band สำหรับ Add Object ใหม่
    const [showAddMenu, setShowAddMenu] = useState(false); // แสดง/ซ่อนเมนู Add
    const [showCopyMenu, setShowCopyMenu] = useState(false); // แสดง/ซ่อนเมนู Copy/Duplicate
    const [objectFrmCode, setObjectFrmCode] = useState(''); // FRM code ที่แปลงจาก object
    const [showConvertMenu, setShowConvertMenu] = useState(false); // แสดง/ซ่อนเมนู Convert
    const [selectedObjectsForConvert, setSelectedObjectsForConvert] = useState([]); // Object IDs ที่เลือกสำหรับ convert
    const [selectedBandForConvert, setSelectedBandForConvert] = useState(''); // Band ที่เลือกสำหรับ convert
    const [convertedObjectsCode, setConvertedObjectsCode] = useState(''); // FRM code ของ objects ที่ convert
    const [convertedBandCode, setConvertedBandCode] = useState(''); // FRM code ของ band ที่ convert
    const [convertedContentCode, setConvertedContentCode] = useState(''); // FRM code ของ content section (โครงสร้าง)
    const [showCopySuccess, setShowCopySuccess] = useState(false); // แสดง label แจ้งเตือนคัดลอกสำเร็จ
    const [copyButtonBounce, setCopyButtonBounce] = useState(false); // animation สำหรับปุ่มคัดลอก
    
    // Scan Properties State
    const [showScanModal, setShowScanModal] = useState(false); // แสดง/ซ่อน Modal สแกนคุณสมบัติ
    const [existingConditions, setExistingConditions] = useState({ header: [], detail: [], footer: [], foreground: [] }); // เงื่อนไขเดิมจากฐานข้อมูล
    const [scanResult, setScanResult] = useState(null); // ผลการสแกน
    const [isScanning, setIsScanning] = useState(false); // กำลังสแกน
    const [saveOption, setSaveOption] = useState('new_only'); // ตัวเลือกการบันทึก: 'new_only', 'all', 'overwrite'
    const [expandedConditions, setExpandedConditions] = useState(new Set()); // เก็บ ID ของ conditional attributes ที่ expand แล้ว
    const [showConditionalAttributeModal, setShowConditionalAttributeModal] = useState(false); // แสดง/ซ่อน Modal เลือก Conditional Attribute
    const [availableConditionalAttributes, setAvailableConditionalAttributes] = useState([]); // Conditional attributes ที่พร้อมใช้จากฐานข้อมูล
    
    // Save As Modal State
    const [showSaveModal, setShowSaveModal] = useState(false);
    const [saveFormData, setSaveFormData] = useState({
        fileName: '',
        langth: '', // ชื่อภาษาไทย
        langen: '', // ชื่อภาษาอังกฤษ
        comment: ''
    });
    
    // Band Visibility Toggles (4 Bands × 4 Object Types = 16 toggles)
    const [bandVisibility, setBandVisibility] = useState({
        header: { text: true, line: true, compute: true, rectangle: true },
        detail: { text: true, line: true, compute: true, rectangle: true },
        footer: { text: true, line: true, compute: true, rectangle: true },
        foreground: { text: true, line: true, compute: true, rectangle: true }
    });
    
    // Layout Visibility Toggles (for outlines/rectangles)
    const [layoutVisibility, setLayoutVisibility] = useState({
        header: { text: true, line: true, compute: true, rectangle: true },
        detail: { text: true, line: true, compute: true, rectangle: true },
        footer: { text: true, line: true, compute: true, rectangle: true },
        foreground: { text: true, line: true, compute: true, rectangle: true }
    });
    
    // UI Helpers Visibility
    const [showCenterPoint, setShowCenterPoint] = useState(true);
    
    // Interaction State
    const [selectedId, setSelectedId] = useState(null); // Unique ID of selected object
    const [dragState, setDragState] = useState(null); // { id, startX, startY, originalX, originalY }
    const [panState, setPanState] = useState(null);
    const [dividerDrag, setDividerDrag] = useState(null); // 'header' - สำหรับย้าย line (ปรับความสูง)
    const [dividerExceedsBoundary, setDividerExceedsBoundary] = useState(false); // ตรวจสอบว่า divider เกินขอบเขตหรือไม่
    const [editingObject, setEditingObject] = useState(null); // { obj, band, index } for editing
    const [lineSyncSettings, setLineSyncSettings] = useState({
        syncAxis: true,  // sync แกน: แนวนอน = sync Y (y1=y2), แนวตั้ง = sync X (x1=x2)
        syncLength: true // sync ความยาว: แนวนอน = sync X (x2=x1+length), แนวตั้ง = sync Y (y2=y1+length)
    });
    const [originalLineValues, setOriginalLineValues] = useState(null); // เก็บค่าเดิมเมื่อเปิด editing panel
    const [originalLineLength, setOriginalLineLength] = useState(null); // เก็บความยาวเดิมเมื่อเปิด editing panel
    const previousLineValuesRef = useRef(null); // เก็บค่าก่อนหน้าเพื่อคำนวณ delta สำหรับ sync
    const lineOrientationRef = useRef(null); // เก็บทิศทางของเส้น (true = แนวนอน, false = แนวตั้ง) เพื่อไม่ให้เปลี่ยนเมื่อแก้ไขค่า
    const lastEditingObjectIdRef = useRef(null); // เก็บ uniqueId ของ object ที่แก้ไขล่าสุด
    
    // Reset line sync state เมื่อเปิด editing panel สำหรับ line object ใหม่
    useEffect(() => {
        if (editingObject && editingObject.obj.type === 'line') {
            const currentId = editingObject.uniqueId || `${editingObject.band}-${editingObject.index}`;
            
            // ถ้าเป็น object ใหม่ (uniqueId เปลี่ยน) ให้ reset state
            if (lastEditingObjectIdRef.current !== currentId) {
                const obj = editingObject.obj;
                const x1 = obj.x1 || 0;
                const x2 = obj.x2 || 0;
                const y1 = obj.y1 || 0;
                const y2 = obj.y2 || 0;
                
                // ตรวจสอบทิศทางของเส้น
                const isHorizontal = Math.abs(x2 - x1) >= Math.abs(y2 - y1);
                lineOrientationRef.current = isHorizontal;
                
                // คำนวณความยาวเริ่มต้นจาก .frm
                const length = isHorizontal ? Math.abs(x2 - x1) : Math.abs(y2 - y1);
                setOriginalLineLength(length);
                
                setOriginalLineValues({ x1, x2, y1, y2 });
                previousLineValuesRef.current = { x1, x2, y1, y2 };
                setLineSyncSettings({ syncAxis: true, syncLength: true }); // Reset เป็น default
                lastEditingObjectIdRef.current = currentId;
            }
        } else if (!editingObject) {
            // เมื่อปิด editing panel ให้ reset
            lastEditingObjectIdRef.current = null;
            setOriginalLineLength(null);
        }
    }, [editingObject]);
    const [resizeState, setResizeState] = useState(null); // { id, handle, startX, startY, originalWidth, originalHeight, originalX, originalY }
    const [selectedBandLine, setSelectedBandLine] = useState(null); // 'header' | 'detail' | 'footer' | null - line ที่เลือก (สำหรับ band divider)
    const [bandLineHoverHandle, setBandLineHoverHandle] = useState(null); // 'header-left' | 'header-right' | 'detail-left' | 'detail-right' | 'footer-left' | 'footer-right' | null - handle ที่ hover (สำหรับ band divider)
    const [lineObjectHoverHandle, setLineObjectHoverHandle] = useState(null); // { uniqueId: string, handle: 'start' | 'end' } | null - handle ที่ hover สำหรับ line objects

    // State for customizable band heights
    const [bandHeights, setBandHeights] = useState({ header: 0, detail: 0, footer: 0 });
    
    // State for footer level (ปรับระดับ footer - ใช้ปุ่ม +/-)
    const [footerLevel, setFooterLevel] = useState(0); // หน่วย: FRM units - เก็บค่ารวมที่ปรับไปแล้ว
    
    // State for band line widths (extend beyond A4 width) - เก็บเป็นหน่วย pixels
    const [bandLineWidths, setBandLineWidths] = useState({ 
        header: 40, // 20px ขยายไปซ้าย + 20px ขยายไปขวา
        detail: 40,
        footer: 40
    });
    
    // State for band line resize (เมื่อดึงด้านข้างเพื่อปรับความยาว)
    const [bandLineResize, setBandLineResize] = useState(null); // { band: 'header'|'detail'|'footer', handle: 'left'|'right', startX, originalWidth }

    // Undo/Redo History State (เก็บได้ 5 สเต็ป)
    const MAX_HISTORY_STEPS = 5;
    const [undoStack, setUndoStack] = useState([]); // Array ของ frmData states
    const [redoStack, setRedoStack] = useState([]); // Array ของ frmData states
    const isUndoRedoRef = useRef(false); // Flag เพื่อป้องกันการบันทึก history ระหว่าง undo/redo
    const skipHistoryRef = useRef(true); // Flag เพื่อข้ามการบันทึก history ครั้งแรก (เมื่อโหลดไฟล์)
    const previousFrmDataRef = useRef(null); // เก็บ frmData ก่อนหน้าเพื่อเปรียบเทียบ

    // Helper function สำหรับบันทึก history
    const saveToHistory = useCallback((newFrmData) => {
        if (isUndoRedoRef.current || skipHistoryRef.current) return; // ไม่บันทึก history ถ้ากำลัง undo/redo หรือ skip
        if (!newFrmData) return;
        
        // Deep clone frmData เพื่อเก็บใน history
        const clonedData = JSON.parse(JSON.stringify(newFrmData));
        
        setUndoStack(prev => {
            // ตรวจสอบว่าข้อมูลเปลี่ยนจริงๆ (เปรียบเทียบกับ history ล่าสุด)
            const lastHistory = prev.length > 0 ? prev[prev.length - 1] : null;
            if (lastHistory) {
                const lastHistoryStr = JSON.stringify(lastHistory);
                const currentDataStr = JSON.stringify(clonedData);
                // ถ้าข้อมูลเหมือนกัน ไม่ต้องบันทึก
                if (lastHistoryStr === currentDataStr) {
                    return prev;
                }
            }
            
            const newStack = [...prev, clonedData];
            // จำกัดจำนวน history ไม่เกิน MAX_HISTORY_STEPS
            if (newStack.length > MAX_HISTORY_STEPS) {
                return newStack.slice(-MAX_HISTORY_STEPS);
            }
            return newStack;
        });
        
        // ลบ redo stack เมื่อมีการแก้ไขใหม่
        setRedoStack([]);
        previousFrmDataRef.current = clonedData;
    }, []);

    // Undo function
    const handleUndo = useCallback(() => {
        setUndoStack(prev => {
            if (prev.length === 0 || !frmData) return prev;
            
            isUndoRedoRef.current = true;
            skipHistoryRef.current = true;
            
            // เก็บสถานะปัจจุบันไว้ใน redo stack
            const currentState = JSON.parse(JSON.stringify(frmData));
            setRedoStack(redoPrev => {
                const newStack = [...redoPrev, currentState];
                if (newStack.length > MAX_HISTORY_STEPS) {
                    return newStack.slice(-MAX_HISTORY_STEPS);
                }
                return newStack;
            });
            
            // Restore สถานะก่อนหน้า (ใช้ setTimeout เพื่อให้แน่ใจว่า state update เสร็จแล้ว)
            const previousState = prev[prev.length - 1];
            const restoredState = JSON.parse(JSON.stringify(previousState));
            setTimeout(() => {
                setFrmData(restoredState);
                previousFrmDataRef.current = restoredState;
            }, 0);
            
            setTimeout(() => {
                isUndoRedoRef.current = false;
                skipHistoryRef.current = false;
            }, 150);
            
            return prev.slice(0, -1);
        });
    }, [frmData]);

    // Redo function
    const handleRedo = useCallback(() => {
        setRedoStack(prev => {
            if (prev.length === 0 || !frmData) return prev;
            
            isUndoRedoRef.current = true;
            skipHistoryRef.current = true;
            
            // เก็บสถานะปัจจุบันไว้ใน undo stack
            const currentState = JSON.parse(JSON.stringify(frmData));
            setUndoStack(undoPrev => {
                const newStack = [...undoPrev, currentState];
                if (newStack.length > MAX_HISTORY_STEPS) {
                    return newStack.slice(-MAX_HISTORY_STEPS);
                }
                return newStack;
            });
            
            // Restore สถานะถัดไป (ใช้ setTimeout เพื่อให้แน่ใจว่า state update เสร็จแล้ว)
            const nextState = prev[prev.length - 1];
            const restoredState = JSON.parse(JSON.stringify(nextState));
            setTimeout(() => {
                setFrmData(restoredState);
                previousFrmDataRef.current = restoredState;
            }, 0);
            
            setTimeout(() => {
                isUndoRedoRef.current = false;
                skipHistoryRef.current = false;
            }, 150);
            
            return prev.slice(0, -1);
        });
    }, [frmData]);

    // Keyboard event listener สำหรับ Ctrl+Z (Undo) และ Ctrl+R/Ctrl+Y (Redo)
    // Initialize bandHeights จาก metadata เมื่อ frmData เปลี่ยน
    useEffect(() => {
        if (frmData?.metadata) {
            const metadata = frmData.metadata;
            // Initialize เฉพาะเมื่อ bandHeights ยังเป็นค่า default (0, 0, 0)
            // หรือเมื่อค่าใน metadata แตกต่างจากค่าใน bandHeights มาก (อาจเป็นไฟล์ใหม่)
            const isDefault = bandHeights.header === 0 && bandHeights.detail === 0 && bandHeights.footer === 0;
            const isDifferent = 
                Math.abs(bandHeights.header - (metadata.headerHeight || 0)) > 10 ||
                Math.abs(bandHeights.detail - (metadata.detailHeight || 0)) > 10 ||
                Math.abs(bandHeights.footer - (metadata.footerHeight || 0)) > 10;
            
            if (isDefault || isDifferent) {
                setBandHeights({
                    header: metadata.headerHeight || 0,
                    detail: metadata.detailHeight || 0,
                    footer: metadata.footerHeight || 0
                });
            }
        }
    }, [frmData?.metadata?.headerHeight, frmData?.metadata?.detailHeight, frmData?.metadata?.footerHeight]);
    
    useEffect(() => {
        const handleKeyDown = (e) => {
            // ตรวจสอบว่าไม่ใช่ input/textarea ที่กำลัง focus
            const target = e.target;
            const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
            
            // Ctrl+Z สำหรับ Undo (ถ้าไม่ใช่ใน input field)
            if (e.ctrlKey && e.key === 'z' && !e.shiftKey && !isInput) {
                e.preventDefault();
                handleUndo();
            }
            // Ctrl+R สำหรับ Redo (ถ้าไม่ใช่ใน input field) - ระวังอาจ conflict กับ browser refresh
            if (e.ctrlKey && e.key === 'r' && !e.shiftKey && !isInput) {
                e.preventDefault();
                handleRedo();
            }
            // Ctrl+Y สำหรับ Redo
            if (e.ctrlKey && e.key === 'y' && !e.shiftKey && !isInput) {
                e.preventDefault();
                handleRedo();
            }
            // Ctrl+Shift+Z สำหรับ Redo (บางระบบ)
            if (e.ctrlKey && e.key === 'z' && e.shiftKey && !isInput) {
                e.preventDefault();
                handleRedo();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [handleUndo, handleRedo]);

    // บันทึก history เมื่อ frmData เปลี่ยน (แต่ไม่ใช่ตอน undo/redo หรือครั้งแรก)
    // ใช้ debounce เพื่อป้องกันการบันทึกบ่อยเกินไป
    useEffect(() => {
        if (!frmData) {
            previousFrmDataRef.current = null;
            return;
        }
        
        // ข้ามการบันทึกถ้ากำลัง undo/redo หรือ skip history
        if (isUndoRedoRef.current || skipHistoryRef.current) {
            return;
        }
        
        // เปรียบเทียบกับ frmData ก่อนหน้า
        const previousDataStr = previousFrmDataRef.current ? JSON.stringify(previousFrmDataRef.current) : null;
        const currentDataStr = JSON.stringify(frmData);
        
        // บันทึก history เฉพาะเมื่อข้อมูลเปลี่ยนจริงๆ
        if (previousDataStr !== currentDataStr) {
            // ใช้ setTimeout เพื่อ debounce และป้องกัน infinite loop
            const timer = setTimeout(() => {
                if (isUndoRedoRef.current || skipHistoryRef.current) return;
                
                // Deep clone และบันทึกใน history
                const clonedData = JSON.parse(JSON.stringify(frmData));
                
                setUndoStack(prev => {
                    // ตรวจสอบว่าข้อมูลเปลี่ยนจริงๆ (เปรียบเทียบกับ history ล่าสุด)
                    const lastHistory = prev.length > 0 ? prev[prev.length - 1] : null;
                    if (lastHistory) {
                        const lastHistoryStr = JSON.stringify(lastHistory);
                        const currentDataStr = JSON.stringify(clonedData);
                        // ถ้าข้อมูลเหมือนกัน ไม่ต้องบันทึก
                        if (lastHistoryStr === currentDataStr) {
                            return prev;
                        }
                    }
                    
                    const newStack = [...prev, clonedData];
                    // จำกัดจำนวน history ไม่เกิน MAX_HISTORY_STEPS
                    if (newStack.length > MAX_HISTORY_STEPS) {
                        return newStack.slice(-MAX_HISTORY_STEPS);
                    }
                    return newStack;
                });
                
                // ลบ redo stack เมื่อมีการแก้ไขใหม่
                setRedoStack([]);
                previousFrmDataRef.current = clonedData;
            }, 100);
            
            return () => clearTimeout(timer);
        }
    }, [frmData]);

    // Sync band heights and detail row height when data is loaded
    useEffect(() => {
        if (frmData?.metadata) {
            setBandHeights({
                header: frmData.metadata.headerHeight || 0,
                detail: frmData.metadata.detailHeight || 0,
                footer: frmData.metadata.footerHeight || 0
            });
            setDetailRowHeight(frmData.metadata.detailHeight || 500);
        }
    }, [frmData]);
    
    // Refs
    const containerRef = useRef(null);
    const svgRef = useRef(null);
    
    // Handle split divider dragging
    useEffect(() => {
        if (!splitDividerDragging) return;
        
        const handleMouseMove = (e) => {
            if (!splitMode) return;
            const container = document.querySelector('.flex-1.flex');
            if (!container) return;
            
            const containerRect = container.getBoundingClientRect();
            const newPosition = ((e.clientX - containerRect.left) / containerRect.width) * 100;
            
            // Limit between 20% and 80%
            const clampedPosition = Math.max(20, Math.min(80, newPosition));
            setSplitDividerPosition(clampedPosition);
        };
        
        const handleMouseUp = () => {
            setSplitDividerDragging(false);
        };
        
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        
        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [splitDividerDragging, splitMode]);

    // --- Helpers ---

    // Generate unique ID for objects (must be stable and unique per object)
    const getObjectId = (obj, band, rowIndex = 0) => {
        // Use obj.name + band + rowIndex as unique identifier
        // obj.name should be unique within a band in FRM files
        return obj._uniqueId || `${band}_${obj.name}_${rowIndex}`;
    };

    // Extract all compute expressions from FRM data
    const computeExpressions = useMemo(() => {
        if (!frmData) return [];
        
        const expressions = [];
        Object.keys(frmData.bands).forEach(bandName => {
            const band = frmData.bands[bandName];
            if (band.objects) {
                band.objects.forEach(obj => {
                    if (obj.type === 'compute' && obj.expression) {
                        expressions.push({
                            name: obj.name,
                            expression: obj.expression,
                            band: bandName
                        });
                    }
                });
            }
        });
        
        return expressions;
    }, [frmData]);

    // Layout Calculation
    const layout = useMemo(() => {
        // Canvas Dimensions (Fixed)
        const canvasWidthPx = FIXED_CANVAS_SIZE * BASE_SCALE;
        const canvasHeightPx = FIXED_CANVAS_SIZE * BASE_SCALE;
        
        // Center Point
        const centerX = canvasWidthPx / 2;
        const centerY = canvasHeightPx / 2;
        
        // Form Dimensions (Dynamic based on formType)
        const formTypeConfig = FORM_TYPES[formType] || FORM_TYPES['a4-portrait'];
        let formWidthPx, formHeightPx;
        
        if (formTypeConfig.width && formTypeConfig.height) {
            formWidthPx = formTypeConfig.width * BASE_SCALE;
            formHeightPx = formTypeConfig.height * BASE_SCALE;
        } else {
            // Default to A4 if no form type selected
            formWidthPx = A4_WIDTH_UNITS * BASE_SCALE;
            formHeightPx = A4_HEIGHT_UNITS * BASE_SCALE;
        }
        
        // Form Top-Left Position (Absolute Center)
        const formLeft = centerX - (formWidthPx / 2);
        const formTop = centerY - (formHeightPx / 2);

        return {
            canvasWidthPx,
            canvasHeightPx,
            a4Left: formLeft, // Keep name for backward compatibility
            a4Top: formTop, // Keep name for backward compatibility
            a4WidthPx: formWidthPx, // Keep name for backward compatibility
            a4HeightPx: formHeightPx, // Keep name for backward compatibility
            formLeft,
            formTop,
            formWidthPx,
            formHeightPx,
            formTypeConfig,
            scale: BASE_SCALE
        };
    }, [formType]);

    // Band Offsets Calculation
    const bandOffsets = useMemo(() => {
        // Use state-based heights instead of raw metadata to allow resizing
        const headerHeight = bandHeights.header * BASE_SCALE;
        const detailHeight = bandHeights.detail * BASE_SCALE;
        const footerHeight = bandHeights.footer * BASE_SCALE;
        
        // Page Margins (Use raw values, default to 0 if not present)
        const rawMarginTop = frmData?.metadata?.marginTop || 0;
        const rawMarginLeft = frmData?.metadata?.marginLeft || 0;
        const rawMarginBottom = frmData?.metadata?.marginBottom || 0;
        
        const marginTop = rawMarginTop * BASE_SCALE;
        const marginLeft = rawMarginLeft * BASE_SCALE;
        const marginBottom = rawMarginBottom * BASE_SCALE;

        // Calculate total detail rows height
        const totalDetailRowsHeight = (detailRowHeight * BASE_SCALE) * detailRows;

        // Calculate detail top first (ชิด header bottom โดยตรง)
        const detailTop = layout.formTop + marginTop + headerHeight;
        
        // Footer position calculation - ไม่ปรับตาม formType (แสดงผลปกติ)
        // Footer should start after all detail rows (ใช้ marginTop จาก .frm)
        const footerTop = layout.formTop + marginTop + headerHeight + totalDetailRowsHeight;
        
        // Foreground band overlays on ALL bands (header, detail, footer), so use form top + margin
        const foregroundTop = layout.formTop + marginTop;
        
        // Return structure with top and left for each band
        return {
            header: {
                top: layout.formTop + marginTop, 
                left: layout.formLeft + marginLeft 
            },
            detail: { 
                top: layout.formTop + marginTop + headerHeight, 
                left: layout.formLeft + marginLeft 
            },
            footer: { 
                top: footerTop, 
                left: layout.formLeft + marginLeft 
            },
            foreground: { 
                top: foregroundTop, 
                left: layout.formLeft + marginLeft 
            },
            // Legacy support for old code
            contentX: marginLeft,
            contentY: marginTop
        };
    }, [bandHeights, detailRows, detailRowHeight, frmData, layout, formType]);

    // --- Event Handlers ---

    // Handle Save Settings (ใช้ร่วมกันสำหรับปุ่ม Save และคีย์ลัด Enter)
    const handleSaveSettings = useCallback(() => {
        if (!editingObject) return;
        
        // Save changes by finding object with uniqueId
        setFrmData(prev => {
            if (!prev) return prev;
            const newBands = { ...prev.bands };
            const band = newBands[editingObject.band];
            const updatedObjects = [...band.objects];
            
            // Find object index by uniqueId
            const objIndex = updatedObjects.findIndex(o => o._uniqueId === editingObject.uniqueId);
            if (objIndex !== -1) {
                updatedObjects[objIndex] = { ...editingObject.obj, _uniqueId: editingObject.uniqueId };
            }
            
            newBands[editingObject.band] = { ...band, objects: updatedObjects };
            return { ...prev, bands: newBands };
        });
        
        // อัพเดท originalLineValues, originalLineLength และ previousLineValuesRef หลังจาก save
        if (editingObject.obj.type === 'line') {
            const savedValues = {
                x1: editingObject.obj.x1 || 0,
                x2: editingObject.obj.x2 || 0,
                y1: editingObject.obj.y1 || 0,
                y2: editingObject.obj.y2 || 0
            };
            setOriginalLineValues(savedValues);
            previousLineValuesRef.current = { ...savedValues };
            
            // คำนวณความยาวใหม่หลังจาก save
            const isHorizontal = Math.abs(savedValues.x2 - savedValues.x1) >= Math.abs(savedValues.y2 - savedValues.y1);
            const newLength = isHorizontal ? Math.abs(savedValues.x2 - savedValues.x1) : Math.abs(savedValues.y2 - savedValues.y1);
            setOriginalLineLength(newLength);
        }
        
        // ไม่ปิด panel - ให้ user ยังแก้ไขต่อได้
        // setEditingObject(null);
    }, [editingObject]);

    // Unified add object function
    const addObject = useCallback((objectType, band) => {
        if (!frmData) return;
        
        const targetBand = band || currentBand;
        const timestamp = Date.now();
        let newObject = null;
        
        if (objectType === 'text') {
            newObject = {
            type: 'text',
                band: targetBand,
            name: `t_${timestamp}`,
                _uniqueId: `${targetBand}_t_${timestamp}_0`,
            x: 1000,
            y: 500,
            width: 5000,
            height: 500,
            text: 'New Text',
            fontSize: 12, // เก็บเป็นค่าบวก
            alignment: 0
        };
        } else if (objectType === 'line') {
            newObject = {
            type: 'line',
                band: targetBand,
            name: `l_${timestamp}`,
                _uniqueId: `${targetBand}_l_${timestamp}_0`,
            x1: 1000,
            y1: 500,
            x2: 5000,
            y2: 500,
            orientation: 'horizontal'
        };
        } else if (objectType === 'compute') {
            newObject = {
            type: 'compute',
                band: targetBand,
            name: `compute_${timestamp}`,
                _uniqueId: `${targetBand}_compute_${timestamp}_0`,
            x: 1000,
            y: 500,
            width: 5000,
            height: 500,
            expression: 'New Expression',
            fontSize: 12, // เก็บเป็นค่าบวก
            alignment: 0
        };
        } else if (objectType === 'rectangle') {
            newObject = {
                type: 'rectangle',
                band: targetBand,
                name: `rect_${timestamp}`,
                _uniqueId: `${targetBand}_rect_${timestamp}_0`,
                x: 1000,
                y: 500,
                width: 5000,
                height: 500,
                penWidth: 26, // ความหนาเส้นขอบ (default 26 units)
                penColor: 0, // สีดำ (0 = black)
                brushColor: 16777215, // สีขาว (16777215 = white)
                brushHatch: 0 // Pattern ของพื้นหลัง (0 = solid)
            };
        }
        
        if (!newObject) return;
        
            setFrmData(prev => {
            const newBands = { ...prev.bands };
            // Ensure band exists
            if (!newBands[targetBand]) {
                newBands[targetBand] = { height: 0, objects: [] };
            }
            newBands[targetBand] = {
                ...newBands[targetBand],
                objects: [...(newBands[targetBand].objects || []), newObject]
            };
            return { ...prev, bands: newBands };
        });
        
        // Close menu after adding
        setShowAddMenu(false);
    }, [frmData, currentBand]);
    
    // Legacy functions for backward compatibility
    const addText = useCallback(() => addObject('text'), [addObject]);
    const addLine = useCallback(() => addObject('line'), [addObject]);
    const addCompute = useCallback(() => addObject('compute'), [addObject]);

    const deleteObject = useCallback(() => {
        if (!frmData || !selectedId) return;
        
        setFrmData(prev => {
            const newBands = { ...prev.bands };
            
            // Find and remove the object by uniqueId
            Object.keys(newBands).forEach(bandName => {
                const band = newBands[bandName];
                if (band.objects) {
                    band.objects = band.objects.filter(obj => obj._uniqueId !== selectedId);
                }
            });
            
            return { ...prev, bands: newBands };
        });
        
        setSelectedId(null);
    }, [frmData, selectedId]);

    // Convert object to FRM code string
    const convertObjectToFrm = useCallback((obj, band) => {
        const type = obj.type || 'text';
        const name = obj.name || `${type}_1`;
        const bandName = band || obj.band || 'header';
        
        if (type === 'text') {
            let text = obj.text || '';
            // Escape for FRM format
            text = text.replace(/"/g, '~"'); // Escape quotes
            text = text.replace(/\r/g, ''); // Remove carriage returns
            // Keep actual newlines
            
            const x = Math.round(obj.x || 0);
            const y = Math.round(obj.y || 0);
            const width = Math.round(obj.width || 100);
            const height = Math.round(obj.height || 50);
            // fontSize เก็บเป็นค่าบวก (12) ใช้โดยตรง
            const fontSize = Math.round(obj.fontSize || 10);
            const alignment = obj.alignment || 0;
            const visible = obj.visible !== undefined ? obj.visible : '1';
            const fontFace = obj.fontFace || 'CordiaUPC';
            const fontWeight = obj.fontWeight || '400';
            
            // Use original values or fallback to default values
            const gradientColor = obj.gradientColor || '0';
            const tooltipBackcolor = obj.tooltipBackcolor || '16777215';
            const tooltipTextcolor = obj.tooltipTextcolor || '0';
            
            // Build conditional attributes string
            let conditionalAttrs = '';
            if (obj.conditionalAttributes && Object.keys(obj.conditionalAttributes).length > 0) {
                Object.entries(obj.conditionalAttributes).forEach(([attrName, attrValue]) => {
                    // Escape quotes in attribute value
                    const escapedValue = String(attrValue).replace(/"/g, '~"');
                    conditionalAttrs += ` ${attrName}="${escapedValue}"`;
                });
            }
            
            return `text(band=${bandName} alignment="${alignment}" text="${text}" border="0" color="0" x="${x}" y="${y}" height="${height}" width="${width}" html.valueishtml="0"  name=${name} visible="${visible}"  font.face="${fontFace}" font.height="-${fontSize}" font.weight="${fontWeight}"  font.family="2" font.pitch="2" font.charset="0"${conditionalAttrs} background.mode="1" background.color="536870912" background.transparency="0" background.gradient.color="${gradientColor}" background.gradient.transparency="0" background.gradient.angle="0" background.brushmode="0" background.gradient.repetition.mode="0" background.gradient.repetition.count="0" background.gradient.repetition.length="100" background.gradient.focus="0" background.gradient.scale="100" background.gradient.spread="100" tooltip.backcolor="${tooltipBackcolor}" tooltip.delay.initial="0" tooltip.delay.visible="32000" tooltip.enabled="0" tooltip.hasclosebutton="0" tooltip.icon="0" tooltip.isbubble="0" tooltip.maxwidth="0" tooltip.textcolor="${tooltipTextcolor}" tooltip.transparency="0" transparency="0" )\n`;
            
        } else if (type === 'line') {
            const x1 = Math.round(obj.x1 || 0);
            const y1 = Math.round(obj.y1 || 0);
            const x2 = Math.round(obj.x2 || 100);
            const y2 = Math.round(obj.y2 || 0);
            const penWidth = Math.round(obj.strokeWidth || 26);
            const visible = obj.visible !== undefined ? obj.visible : '1';
            
            // Use original values or fallback to default values
            const gradientColor = obj.gradientColor || '0';
            const tooltipBackcolor = obj.tooltipBackcolor || '16777215';
            const tooltipTextcolor = obj.tooltipTextcolor || '0';
            
            // Build conditional attributes string
            let conditionalAttrs = '';
            if (obj.conditionalAttributes && Object.keys(obj.conditionalAttributes).length > 0) {
                Object.entries(obj.conditionalAttributes).forEach(([attrName, attrValue]) => {
                    // Escape quotes in attribute value
                    const escapedValue = String(attrValue).replace(/"/g, '~"');
                    conditionalAttrs += ` ${attrName}="${escapedValue}"`;
                });
            }
            
            return `line(band=${bandName} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"  name=${name} visible="${visible}"${conditionalAttrs} pen.style="0" pen.width="${penWidth}" pen.color="0"  background.mode="2" background.color="0" background.transparency="0" background.gradient.color="${gradientColor}" background.gradient.transparency="0" background.gradient.angle="0" background.brushmode="0" background.gradient.repetition.mode="0" background.gradient.repetition.count="0" background.gradient.repetition.length="100" background.gradient.focus="0" background.gradient.scale="100" background.gradient.spread="100" tooltip.backcolor="${tooltipBackcolor}" tooltip.delay.initial="0" tooltip.delay.visible="32000" tooltip.enabled="0" tooltip.hasclosebutton="0" tooltip.icon="0" tooltip.isbubble="0" tooltip.maxwidth="0" tooltip.textcolor="${tooltipTextcolor}" tooltip.transparency="0" )\n`;
            
        } else if (type === 'compute') {
            let expression = obj.expression || '';
            // Escape for FRM format
            expression = expression.replace(/"/g, '~"');
            
            const x = Math.round(obj.x || 0);
            const y = Math.round(obj.y || 0);
            const width = Math.round(obj.width || 100);
            const height = Math.round(obj.height || 50);
            // fontSize เก็บเป็นค่าติดลบ (-12) แต่ใช้ค่าบวกสำหรับการแสดงผล
            const fontSize = Math.abs(Math.round(obj.fontSize || -10));
            const alignment = obj.alignment || 0;
            const visible = obj.visible !== undefined ? obj.visible : '1';
            const fontFace = obj.fontFace || 'CordiaUPC';
            const fontWeight = obj.fontWeight || '400';
            const format = obj.format || '[GENERAL]';
            
            // Use original values or fallback to default values
            const gradientColor = obj.gradientColor || '0';
            const tooltipBackcolor = obj.tooltipBackcolor || '16777215';
            const tooltipTextcolor = obj.tooltipTextcolor || '0';
            
            // Build conditional attributes string
            let conditionalAttrs = '';
            if (obj.conditionalAttributes && Object.keys(obj.conditionalAttributes).length > 0) {
                Object.entries(obj.conditionalAttributes).forEach(([attrName, attrValue]) => {
                    // Escape quotes in attribute value
                    const escapedValue = String(attrValue).replace(/"/g, '~"');
                    conditionalAttrs += ` ${attrName}="${escapedValue}"`;
                });
            }
            
            // Note: expression has spaces around it in FRM format
            return `compute(band=${bandName} alignment="${alignment}" expression=" ${expression} "border="0" color="33554432" x="${x}" y="${y}" height="${height}" width="${width}" format="${format}" html.valueishtml="0"  name=${name} visible="${visible}"  font.face="${fontFace}" font.height="-${fontSize}" font.weight="${fontWeight}"  font.family="2" font.pitch="2" font.charset="0"${conditionalAttrs} background.mode="1" background.color="536870912" background.transparency="0" background.gradient.color="${gradientColor}" background.gradient.transparency="0" background.gradient.angle="0" background.brushmode="0" background.gradient.repetition.mode="0" background.gradient.repetition.count="0" background.gradient.repetition.length="100" background.gradient.focus="0" background.gradient.scale="100" background.gradient.spread="100" tooltip.backcolor="${tooltipBackcolor}" tooltip.delay.initial="0" tooltip.delay.visible="32000" tooltip.enabled="0" tooltip.hasclosebutton="0" tooltip.icon="0" tooltip.isbubble="0" tooltip.maxwidth="0" tooltip.textcolor="${tooltipTextcolor}" tooltip.transparency="0" transparency="0" )\n`;
            
        } else if (type === 'rectangle') {
            const x = Math.round(obj.x || 0);
            const y = Math.round(obj.y || 0);
            const width = Math.round(obj.width || 100);
            const height = Math.round(obj.height || 50);
            const penWidth = Math.round(obj.penWidth || 26);
            const penColor = obj.penColor || '15793151';
            const brushColor = obj.brushColor || '15793151';
            const brushHatch = obj.brushHatch || '6';
            const visible = obj.visible !== undefined ? obj.visible : '1';
            
            // Use original values or fallback to default values
            const gradientColor = obj.gradientColor || '0';
            const tooltipBackcolor = obj.tooltipBackcolor || '16777215';
            const tooltipTextcolor = obj.tooltipTextcolor || '0';
            
            // Build conditional attributes string
            let conditionalAttrs = '';
            if (obj.conditionalAttributes && Object.keys(obj.conditionalAttributes).length > 0) {
                Object.entries(obj.conditionalAttributes).forEach(([attrName, attrValue]) => {
                    // Escape quotes in attribute value
                    const escapedValue = String(attrValue).replace(/"/g, '~"');
                    conditionalAttrs += ` ${attrName}="${escapedValue}"`;
                });
            }
            
            return `rectangle(band=${bandName} x="${x}" y="${y}" height="${height}" width="${width}"  name=${name} visible="${visible}"${conditionalAttrs} brush.hatch="${brushHatch}" brush.color="${brushColor}" pen.style="0" pen.width="${penWidth}" pen.color="${penColor}"  background.mode="2" background.color="0" background.transparency="0" background.gradient.color="${gradientColor}" background.gradient.transparency="0" background.gradient.angle="0" background.brushmode="0" background.gradient.repetition.mode="0" background.gradient.repetition.count="0" background.gradient.repetition.length="100" background.gradient.focus="0" background.gradient.scale="100" background.gradient.spread="100" tooltip.backcolor="${tooltipBackcolor}" tooltip.delay.initial="0" tooltip.delay.visible="32000" tooltip.enabled="0" tooltip.hasclosebutton="0" tooltip.icon="0" tooltip.isbubble="0" tooltip.maxwidth="0" tooltip.textcolor="${tooltipTextcolor}" tooltip.transparency="0" )\n`;
        }
        
        return '';
    }, []);

    // Helper function to find object and its location
    const findObjectLocation = useCallback((objectId) => {
        if (splitMode) {
            // Check left side
            if (leftFrmData) {
                for (const bandName of Object.keys(leftFrmData.bands)) {
                    const band = leftFrmData.bands[bandName];
                    if (band.objects) {
                        const obj = band.objects.find(o => o._uniqueId === objectId);
                        if (obj) {
                            return { side: 'left', obj, band: bandName, data: leftFrmData };
                        }
                    }
                }
            }
            
            // Check right side
            if (rightFrmData) {
                for (const bandName of Object.keys(rightFrmData.bands)) {
                    const band = rightFrmData.bands[bandName];
                    if (band.objects) {
                        const obj = band.objects.find(o => o._uniqueId === objectId);
                        if (obj) {
                            return { side: 'right', obj, band: bandName, data: rightFrmData };
                        }
                    }
                }
            }
        } else {
            // Single mode
            if (frmData) {
                for (const bandName of Object.keys(frmData.bands)) {
                    const band = frmData.bands[bandName];
                    if (band.objects) {
                        const obj = band.objects.find(o => o._uniqueId === objectId);
                        if (obj) {
                            return { side: null, obj, band: bandName, data: frmData };
                        }
                    }
                }
            }
        }
        return null;
    }, [splitMode, frmData, leftFrmData, rightFrmData]);

    // Duplicate object in the same form/side
    const duplicateObject = useCallback(() => {
        if (!selectedId) return;
        
        const location = findObjectLocation(selectedId);
        if (!location) return;
        
        const { obj: foundObj, band: foundBand, data: sourceData, side: sourceSide } = location;
        
        // Create duplicate
        const timestamp = Date.now();
        const duplicatedObj = {
            ...foundObj,
            name: `${foundObj.name}_copy_${timestamp}`,
            _uniqueId: sourceSide 
                ? `${sourceSide}_${foundBand}_${foundObj.name}_copy_${timestamp}_${Date.now()}`
                : `${foundBand}_${foundObj.name}_copy_${timestamp}_${Date.now()}`,
            // Offset position slightly for visibility
            x: foundObj.x ? foundObj.x + 500 : foundObj.x,
            y: foundObj.y ? foundObj.y + 500 : foundObj.y,
            x1: foundObj.x1 ? foundObj.x1 + 500 : foundObj.x1,
            y1: foundObj.y1 ? foundObj.y1 + 500 : foundObj.y1,
            x2: foundObj.x2 ? foundObj.x2 + 500 : foundObj.x2,
            y2: foundObj.y2 ? foundObj.y2 + 500 : foundObj.y2,
        };
        
        if (splitMode && sourceSide) {
            // Update the same side in split mode
            const setData = sourceSide === 'left' ? setLeftFrmData : setRightFrmData;
            setData(prev => {
                if (!prev) return prev;
                const newBands = { ...prev.bands };
                const band = newBands[foundBand];
                newBands[foundBand] = {
                    ...band,
                    objects: [...band.objects, duplicatedObj]
                };
                return { ...prev, bands: newBands };
            });
        } else {
            // Single mode
            setFrmData(prev => {
                const newBands = { ...prev.bands };
                const band = newBands[foundBand];
                newBands[foundBand] = {
                    ...band,
                    objects: [...band.objects, duplicatedObj]
                };
                return { ...prev, bands: newBands };
            });
        }
        
        // Select the new duplicated object
        setTimeout(() => {
            setSelectedId(duplicatedObj._uniqueId);
        }, 0);
        
        setShowCopyMenu(false);
    }, [selectedId, splitMode, findObjectLocation]);

    // Copy object to the other side (split mode only)
    const copyToOtherSide = useCallback(() => {
        if (!selectedId || !splitMode) return;
        
        const location = findObjectLocation(selectedId);
        if (!location || !location.side) return;
        
        const { obj: foundObj, band: foundBand, side: sourceSide } = location;
        const targetSide = sourceSide === 'left' ? 'right' : 'left';
        const targetData = targetSide === 'left' ? leftFrmData : rightFrmData;
        const setTargetData = targetSide === 'left' ? setLeftFrmData : setRightFrmData;
        
        if (!targetData) return;
        
        // Create duplicate for target side
        const timestamp = Date.now();
        const duplicatedObj = {
            ...foundObj,
            name: `${foundObj.name}_from_${sourceSide}_${timestamp}`,
            _uniqueId: `${targetSide}_${foundBand}_${foundObj.name}_copy_${timestamp}_${Date.now()}`,
            // Offset position slightly
            x: foundObj.x ? foundObj.x + 500 : foundObj.x,
            y: foundObj.y ? foundObj.y + 500 : foundObj.y,
            x1: foundObj.x1 ? foundObj.x1 + 500 : foundObj.x1,
            y1: foundObj.y1 ? foundObj.y1 + 500 : foundObj.y1,
            x2: foundObj.x2 ? foundObj.x2 + 500 : foundObj.x2,
            y2: foundObj.y2 ? foundObj.y2 + 500 : foundObj.y2,
        };
        
        // Add to target
        setTargetData(prev => {
            if (!prev) return prev;
            const newBands = { ...prev.bands };
            if (!newBands[foundBand]) {
                newBands[foundBand] = { height: 0, objects: [] };
            }
            const band = newBands[foundBand];
            newBands[foundBand] = {
                ...band,
                objects: [...(band.objects || []), duplicatedObj]
            };
            return { ...prev, bands: newBands };
        });
        
        // Select the new copied object
        setTimeout(() => {
            setSelectedId(duplicatedObj._uniqueId);
        }, 0);
        
        setShowCopyMenu(false);
    }, [selectedId, splitMode, findObjectLocation, leftFrmData, rightFrmData]);

    // Helper function to refresh CSRF token
    const refreshCsrfToken = async () => {
        try {
            const refreshRes = await fetch('/csrf-refresh', {
                method: 'GET',
                credentials: 'same-origin',
                headers: {
                    'Accept': 'application/json',
                }
            });
            
            if (refreshRes.ok) {
                const refreshData = await refreshRes.json();
                // อัพเดท CSRF token ใน meta tag
                if (refreshData.csrf_token) {
                    const metaTag = document.querySelector('meta[name="csrf-token"]');
                    if (metaTag) {
                        metaTag.setAttribute('content', refreshData.csrf_token);
                    }
                }
                return refreshData.csrf_token || document.querySelector('meta[name="csrf-token"]')?.content || '';
            }
        } catch (error) {
            console.warn('Failed to refresh CSRF token:', error);
        }
        return null;
    };

    // Helper function to parse FRM file
    const parseFrmFile = async (file, side = null) => {
        const formData = new FormData();
        formData.append('file', file);
        
        // ดึง CSRF token จาก meta tag หรือ cookie
        const getCsrfToken = () => {
            // ลองดึงจาก meta tag ก่อน (วิธีหลัก)
            const metaToken = document.querySelector('meta[name="csrf-token"]')?.content;
            if (metaToken) return metaToken;
            
            // ถ้าไม่มี ลองดึงจาก cookie (Laravel ใช้ XSRF-TOKEN)
            const cookies = document.cookie.split(';');
            for (let cookie of cookies) {
                const [name, value] = cookie.trim().split('=');
                if (name === 'XSRF-TOKEN') {
                    return decodeURIComponent(value);
                }
            }
            
            return '';
        };
        
        const csrfToken = getCsrfToken();
        
        if (!csrfToken) {
            const shouldRefresh = confirm('ไม่พบ CSRF token กรุณา refresh หน้าเว็บและลองอีกครั้ง');
            if (shouldRefresh) {
                window.location.reload();
            }
            return {
                success: false,
                message: 'ไม่พบ CSRF token'
            };
        }
        
        // เพิ่ม CSRF token ใน FormData ด้วย (Laravel อาจตรวจสอบจาก FormData หรือ header)
        formData.append('_token', csrfToken);
        
        try {
            const res = await fetch('/admin/frm-editor/parse', {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': csrfToken,
                    'X-XSRF-TOKEN': csrfToken, // Laravel รองรับทั้งสอง header
                    'Accept': 'application/json',
                    // ไม่ต้องตั้ง Content-Type เพราะ browser จะตั้งให้อัตโนมัติเมื่อใช้ FormData
                },
                credentials: 'same-origin', // ส่ง cookies รวมถึง session cookie (สำคัญสำหรับ CSRF)
                body: formData
            });
            
            // ตรวจสอบ 401 error (Unauthorized - Session หมดอายุ)
            if (res.status === 401) {
                const shouldReload = confirm('Session หมดอายุ กรุณา Login ใหม่\n\nกด OK เพื่อไปหน้า Login');
                if (shouldReload) {
                    window.location.href = '/login';
                }
                return {
                    success: false,
                    message: 'Session หมดอายุ กรุณา Login ใหม่'
                };
            }
            
            // ตรวจสอบ 419 error (CSRF token mismatch)
            if (res.status === 419) {
                // ลอง refresh CSRF token ก่อน (โดยไม่ต้อง reload หน้าเว็บ)
                const newCsrfToken = await refreshCsrfToken();
                if (newCsrfToken) {
                    // ลองส่ง request อีกครั้งด้วย token ใหม่
                    formData.set('_token', newCsrfToken);
                    const retryRes = await fetch('/admin/frm-editor/parse', {
                        method: 'POST',
                        headers: {
                            'X-CSRF-TOKEN': newCsrfToken,
                            'X-XSRF-TOKEN': newCsrfToken,
                            'Accept': 'application/json',
                        },
                        credentials: 'same-origin',
                        body: formData
                    });
                    
                    // ถ้ายังได้ 419 อีก แสดงว่าต้อง reload
                    if (retryRes.status === 419) {
                        const shouldRefresh = confirm('Session หมดอายุ กรุณา refresh หน้าเว็บเพื่อดึง token ใหม่');
                        if (shouldRefresh) {
                            window.location.reload();
                        }
                        return {
                            success: false,
                            message: 'CSRF token mismatch - กรุณา refresh หน้าเว็บ'
                        };
                    }
                    
                    // ถ้า retry สำเร็จ ให้ process response ต่อ
                    if (!retryRes.ok) {
                        const errorData = await retryRes.json().catch(() => ({}));
                        return {
                            success: false,
                            message: errorData.message || `เกิดข้อผิดพลาด (${retryRes.status})`
                        };
                    }
                    
                    const retryData = await retryRes.json();
                    if (retryData.success) {
                        // Add unique IDs to all objects
                        const processedData = { ...retryData.data };
                        Object.keys(processedData.bands).forEach(bandName => {
                            const band = processedData.bands[bandName];
                            if (band.objects) {
                                band.objects = band.objects.map((obj, idx) => ({
                                    ...obj,
                                    _uniqueId: `${side || 'main'}_${bandName}_${obj.name || obj.type}_${idx}_${Date.now()}`
                                }));
                            }
                        });
                        
                        return {
                            success: true,
                            data: processedData,
                            fileName: file.name,
                            filePath: retryData.originalFilePath
                        };
                    } else {
                        return {
                            success: false,
                            message: retryData.message || 'เกิดข้อผิดพลาดในการ parse ไฟล์'
                        };
                    }
                }
                
                // ถ้า refresh ไม่สำเร็จ ให้ reload หน้าเว็บ
                const shouldRefresh = confirm('Session หมดอายุ กรุณา refresh หน้าเว็บเพื่อดึง token ใหม่');
                if (shouldRefresh) {
                    window.location.reload();
                }
                return {
                    success: false,
                    message: 'CSRF token mismatch - กรุณา refresh หน้าเว็บ'
                };
            }
            
            // ตรวจสอบ error อื่นๆ
            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                return {
                    success: false,
                    message: errorData.message || `เกิดข้อผิดพลาด (${res.status})`
                };
            }
            
            const data = await res.json();
                
            if (data.success) {
                // Add unique IDs to all objects
                const processedData = { ...data.data };
                Object.keys(processedData.bands).forEach(bandName => {
                    const band = processedData.bands[bandName];
                    if (band.objects) {
                        band.objects = band.objects.map((obj, idx) => ({
                            ...obj,
                            _uniqueId: `${side || 'main'}_${bandName}_${obj.name || obj.type}_${idx}_${Date.now()}`
                        }));
                    }
                });
                
                return {
                    success: true,
                    data: processedData,
                    fileName: file.name,
                    filePath: data.originalFilePath
                };
            } else {
                return {
                    success: false,
                    message: data.message || 'เกิดข้อผิดพลาดในการ parse ไฟล์'
                };
            }
        } catch (error) {
            console.error('Parse error:', error);
            return {
                success: false,
                message: error.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ'
            };
        }
    };

    const handleFileDrop = async (e) => {
        e.preventDefault();
        const file = e.dataTransfer?.files[0] || e.target?.files[0];
        if (!file) return;

        // ถ้าเป็น split mode ให้เลือก side
        if (splitMode) {
            // ต้องเลือก side ก่อน
            return;
        }

        // เริ่ม loading
        setIsLoading(true);
        
        try {
            const result = await parseFrmFile(file);
            
            if (result.success) {
                // เก็บ originalFilePath และ originalFileName
                if (result.filePath) {
                    setOriginalFilePath(result.filePath);
                }
                if (result.fileName) {
                    setOriginalFileName(result.fileName);
                }
                
                // Reset history เมื่อโหลดไฟล์ใหม่
                skipHistoryRef.current = true;
                setUndoStack([]);
                setRedoStack([]);
                previousFrmDataRef.current = null;
                
                setFrmData(result.data);
                
                // Initialize bandHeights จาก metadata
                if (result.data?.metadata) {
                    const metadata = result.data.metadata;
                    setBandHeights({
                        header: metadata.headerHeight || 0,
                        detail: metadata.detailHeight || 0,
                        footer: metadata.footerHeight || 0
                    });
                }
                
                // เตรียมข้อมูลสำหรับ Save Form
                const langth = result.data.metadata?.name || result.data.metadata?.formName || '';
                const langen = result.data.metadata?.name || result.data.metadata?.formName || '';
                
                setSaveFormData({
                    fileName: file.name.replace('.FRM', ''),
                    langth: langth,
                    langen: langen,
                    comment: result.data.metadata?.comment || ''
                });
                
                // ย้ายตำแหน่งไปที่หัวกระดาษ A4 (top of form)
                // ใช้ setTimeout เพื่อให้แน่ใจว่า layout ได้คำนวณแล้ว
                setTimeout(() => {
                if (containerRef.current) {
                        const zoomFactor = zoomLevel / 100;
                        // Scroll ไปที่หัวกระดาษ (formTop) โดยให้อยู่กึ่งกลางแนวนอน
                        const formCenterX = layout.formLeft + layout.formWidthPx / 2;
                        const scrollX = (formCenterX * zoomFactor) - (containerRef.current.clientWidth / 2);
                        const scrollY = (layout.formTop * zoomFactor) - 20; // -20 เพื่อให้มีระยะห่างเล็กน้อยจากขอบบน
                        containerRef.current.scrollTo({
                            left: Math.max(0, scrollX),
                            top: Math.max(0, scrollY),
                            behavior: 'smooth'
                        });
                    }
                }, 200);
                
                // ตั้งค่า flag หลังจาก setState ทำงานแล้ว
                setTimeout(() => {
                    skipHistoryRef.current = false;
                    if (result.data) {
                        previousFrmDataRef.current = JSON.parse(JSON.stringify(result.data));
                    }
                }, 100);
            } else {
                alert(result.message);
            }
        } catch (err) {
            console.error(err);
            alert('Failed to parse file');
        } finally {
            setIsLoading(false);
        }
    };

    // Handle file drop for split view
    const handleSplitFileDrop = async (file, side) => {
        if (side === 'left') {
            setLeftIsLoading(true);
        } else {
            setRightIsLoading(true);
        }
        
        try {
            const result = await parseFrmFile(file, side);
            
            if (result.success) {
                // Initialize bandHeights จาก metadata (สำหรับ split view ใช้ bandHeights เดียวกัน)
                if (result.data?.metadata) {
                    const metadata = result.data.metadata;
                    setBandHeights({
                        header: metadata.headerHeight || 0,
                        detail: metadata.detailHeight || 0,
                        footer: metadata.footerHeight || 0
                    });
                }
                
                if (side === 'left') {
                    setLeftFrmData(result.data);
                    setLeftFileName(result.fileName);
                } else {
                    setRightFrmData(result.data);
                    setRightFileName(result.fileName);
                }
            } else {
                alert(result.message);
            }
        } catch (err) {
            console.error(err);
            alert('Failed to parse file');
        } finally {
            if (side === 'left') {
                setLeftIsLoading(false);
            } else {
                setRightIsLoading(false);
            }
        }
    };

    // Copy object from one side to another
    // Helper function for EditorPane to copy object to other side
    const copyObjectToOtherSide = useCallback((sourceSide, targetSide, objectId) => {
        if (!objectId) return;
        
        const sourceData = sourceSide === 'left' ? leftFrmData : rightFrmData;
        const targetData = targetSide === 'left' ? leftFrmData : rightFrmData;
        const setTargetData = targetSide === 'left' ? setLeftFrmData : setRightFrmData;
        
        if (!sourceData || !targetData) return;
        
        // Find object in source
        let foundObj = null;
        let foundBand = null;
        
        Object.keys(sourceData.bands).forEach(bandName => {
            const band = sourceData.bands[bandName];
            if (band.objects) {
                const obj = band.objects.find(o => o._uniqueId === objectId);
                if (obj) {
                    foundObj = obj;
                    foundBand = bandName;
                }
            }
        });
        
        if (!foundObj || !foundBand) return;
        
        // Create duplicate for target side
        const timestamp = Date.now();
        const duplicatedObj = {
            ...foundObj,
            name: `${foundObj.name}_from_${sourceSide}_${timestamp}`,
            _uniqueId: `${targetSide}_${foundBand}_${foundObj.name}_copy_${timestamp}_${Date.now()}`,
            // Offset position slightly
            x: foundObj.x ? foundObj.x + 500 : foundObj.x,
            y: foundObj.y ? foundObj.y + 500 : foundObj.y,
            x1: foundObj.x1 ? foundObj.x1 + 500 : foundObj.x1,
            y1: foundObj.y1 ? foundObj.y1 + 500 : foundObj.y1,
            x2: foundObj.x2 ? foundObj.x2 + 500 : foundObj.x2,
            y2: foundObj.y2 ? foundObj.y2 + 500 : foundObj.y2,
        };
        
        // Add to target
        setTargetData(prev => {
            if (!prev) return prev;
            const newBands = { ...prev.bands };
            const band = newBands[foundBand];
            newBands[foundBand] = {
                ...band,
                objects: [...band.objects, duplicatedObj]
            };
            return { ...prev, bands: newBands };
        });
        
        // Select the new copied object
        setTimeout(() => {
            setSelectedId(duplicatedObj._uniqueId);
        }, 0);
    }, [leftFrmData, rightFrmData, setSelectedId]);

    // Handle Save As (บันทึกทับไฟล์เดิม)
    const handleSaveAs = async () => {
        if (!frmData) {
            alert('ไม่มีข้อมูล FRM ให้บันทึก');
            return;
        }

        // ตรวจสอบว่ามี originalFilePath หรือไม่
        if (!originalFilePath) {
            alert('ไม่พบไฟล์เดิม กรุณาอัปโหลดไฟล์ใหม่');
            return;
        }

        // ดึง CSRF token จาก meta tag หรือ cookie
        const getCsrfToken = () => {
            // ลองดึงจาก meta tag ก่อน (วิธีหลัก)
            const metaToken = document.querySelector('meta[name="csrf-token"]')?.content;
            if (metaToken) return metaToken;
            
            // ถ้าไม่มี ลองดึงจาก cookie (Laravel ใช้ XSRF-TOKEN)
            const cookies = document.cookie.split(';');
            for (let cookie of cookies) {
                const [name, value] = cookie.trim().split('=');
                if (name === 'XSRF-TOKEN') {
                    return decodeURIComponent(value);
                }
            }
            
            return '';
        };
        
        const csrfToken = getCsrfToken();
        
        if (!csrfToken) {
            const shouldRefresh = confirm('ไม่พบ CSRF token กรุณา refresh หน้าเว็บและลองอีกครั้ง');
            if (shouldRefresh) {
                window.location.reload();
            }
            return;
        }
        
        try {
            const payload = {
                originalFilePath: originalFilePath,
                frmData: frmData,
                bandHeights: bandHeights,
                detailRowHeight: detailRowHeight,
                _token: csrfToken // เพิ่ม token ใน payload ด้วย
            };

            const res = await fetch('/admin/frm-editor/save-over-original', {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': csrfToken,
                    'X-XSRF-TOKEN': csrfToken, // Laravel รองรับทั้งสอง header
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin', // ส่ง cookies รวมถึง session cookie
                body: JSON.stringify(payload)
            });
            
            // ตรวจสอบ 401 error (Unauthorized - Session หมดอายุ)
            if (res.status === 401) {
                const shouldReload = confirm('Session หมดอายุ กรุณา Login ใหม่\n\nกด OK เพื่อไปหน้า Login');
                if (shouldReload) {
                    window.location.href = '/login';
                }
                return;
            }
            
            // ตรวจสอบ 419 error (CSRF token mismatch)
            if (res.status === 419) {
                // ลอง refresh CSRF token ก่อน (โดยไม่ต้อง reload หน้าเว็บ)
                const newCsrfToken = await refreshCsrfToken();
                if (newCsrfToken) {
                    // ลองส่ง request อีกครั้งด้วย token ใหม่
                    payload._token = newCsrfToken;
                    const retryRes = await fetch('/admin/frm-editor/save-over-original', {
                        method: 'POST',
                        headers: {
                            'X-CSRF-TOKEN': newCsrfToken,
                            'X-XSRF-TOKEN': newCsrfToken,
                            'Accept': 'application/json',
                            'Content-Type': 'application/json'
                        },
                        credentials: 'same-origin',
                        body: JSON.stringify(payload)
                    });
                    
                    // ถ้ายังได้ 419 อีก แสดงว่าต้อง reload
                    if (retryRes.status === 419) {
                        const shouldRefresh = confirm('Session หมดอายุ กรุณา refresh หน้าเว็บเพื่อดึง token ใหม่');
                        if (shouldRefresh) {
                            window.location.reload();
                        }
                        return;
                    }
                    
                    // ถ้า retry สำเร็จ ให้ process response ต่อ
                    if (!retryRes.ok) {
                        const errorData = await retryRes.json().catch(() => ({}));
                        alert('เกิดข้อผิดพลาด: ' + (errorData.message || `Error ${retryRes.status}`));
                        return;
                    }
                    
                    const retryData = await retryRes.json();
                    if (retryData.success) {
                        alert('บันทึกไฟล์สำเร็จ!\nไฟล์: ' + retryData.filePath + '\nBackup: ' + retryData.backupPath);
                        setShowSaveModal(false);
                    } else {
                        alert('เกิดข้อผิดพลาด: ' + retryData.message);
                    }
                    return;
                }
                
                // ถ้า refresh ไม่สำเร็จ ให้ reload หน้าเว็บ
                const shouldRefresh = confirm('Session หมดอายุ กรุณา refresh หน้าเว็บเพื่อดึง token ใหม่');
                if (shouldRefresh) {
                    window.location.reload();
                }
                return;
            }
            
            // ตรวจสอบ error อื่นๆ
            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                alert('เกิดข้อผิดพลาด: ' + (errorData.message || `Error ${res.status}`));
                return;
            }
            
            const data = await res.json();
            if (data.success) {
                alert('บันทึกไฟล์สำเร็จ!\nไฟล์: ' + data.filePath + '\nBackup: ' + data.backupPath);
                setShowSaveModal(false);
            } else {
                alert('เกิดข้อผิดพลาด: ' + data.message);
            }
        } catch (err) {
            console.error(err);
            alert('Failed to save file: ' + err.message);
        }
    };

    // Global Mouse Move (Dragging / Panning / Resizing)
    useEffect(() => {
        const handleMouseMove = (e) => {
            // 1. Handling Pan
        if (panState) {
            // In split mode, panState should contain containerRef
            const container = panState.containerRef || containerRef.current;
            if (container) {
                    const dx = e.clientX - panState.startX;
                    const dy = e.clientY - panState.startY;
                    container.scrollLeft = panState.scrollLeft - dx;
                    container.scrollTop = panState.scrollTop - dy;
                }
                return;
            }

            // 2. Handling Band Line Width Resize (ดึงด้านข้างเพื่อปรับความยาวเส้น)
            if (bandLineResize && svgRef.current) {
                const svgRect = svgRef.current.getBoundingClientRect();
                const zoomFactor = zoomLevel / 100;
                const mouseXInSvg = (e.clientX - svgRect.left) / zoomFactor;
                
                const { band, handle, startX, originalWidth } = bandLineResize;
                const formLeft = layout.formLeft;
                const formRight = layout.formLeft + layout.formWidthPx;
                
                if (handle === 'left') {
                    // ดึงด้านซ้าย: ปรับ extension ด้านซ้าย
                    // คำนวณ extension ใหม่จากตำแหน่ง mouse กับขอบซ้ายของ form
                    const newLeftExtension = Math.max(0, formLeft - mouseXInSvg);
                    // ความยาวเส้นใหม่ = form width + extension ซ้าย + extension ขวา (ให้เท่ากับซ้าย)
                    const newWidth = layout.formWidthPx + (newLeftExtension * 2);
                    setBandLineWidths(prev => ({ 
                        ...prev, 
                        [band]: Math.max(layout.formWidthPx, Math.round(newWidth))
                    }));
                } else if (handle === 'right') {
                    // ดึงด้านขวา: ปรับ extension ด้านขวา
                    // คำนวณ extension ใหม่จากตำแหน่ง mouse กับขอบขวาของ form
                    const newRightExtension = Math.max(0, mouseXInSvg - formRight);
                    // ความยาวเส้นใหม่ = form width + extension ซ้าย (ให้เท่ากับขวา) + extension ขวา
                    const newWidth = layout.formWidthPx + (newRightExtension * 2);
                    setBandLineWidths(prev => ({ 
                        ...prev, 
                        [band]: Math.max(layout.formWidthPx, Math.round(newWidth))
                    }));
                }
                return;
            }

            // 3. Handling Divider Resize (ปรับความสูง band)
            // In split mode, we need to find the correct svgRef
            const currentSvgRef = dragState?.svgRef || resizeState?.svgRef || svgRef.current;
            if (dividerDrag && currentSvgRef) {
                const svgRect = currentSvgRef.getBoundingClientRect();
                // Mouse Y in SVG Coordinate Space (Pixels)
                // Note: We need to account for Zoom Level
                const zoomFactor = zoomLevel / 100;
                const mouseY = (e.clientY - svgRect.top) / zoomFactor;
                
                // Relative Y on form paper
                const relativeY = mouseY - layout.formTop;
                
                // Minimum height in pixels (1cm = 1000 units = 50px)
                const minHeightPx = MIN_BAND_HEIGHT_UNITS * BASE_SCALE;
                
                // Get form type config for boundary checking
                const formTypeConfig = FORM_TYPES[formType] || FORM_TYPES[''];
                const rawMarginTop = frmData?.metadata?.marginTop || 0;
                const rawMarginBottom = frmData?.metadata?.marginBottom || 0;
                const marginTop = rawMarginTop * BASE_SCALE;
                const marginBottom = rawMarginBottom * BASE_SCALE;

                if (dividerDrag === 'header') {
                    // Header Divider: ปรับความสูง Header โดยตรง
                    // relativeY = ตำแหน่งเส้น divider จากด้านบน form
                    // ความสูง Header = relativeY - marginTop
                    const headerStartPx = marginTop;
                    let newHeightPx = Math.max(minHeightPx, relativeY - headerStartPx);
                    
                    // จำกัดไม่ให้ header เกิน detail start
                    // Detail start = header start + header height
                    // Detail height = bandHeights.detail (ค่าเก่า - ใช้ได้เพราะไม่ได้ลาก detail)
                    const detailHeightPx = bandHeights.detail * BASE_SCALE;
                    const detailStartPx = headerStartPx + newHeightPx;
                    
                    // จำกัดไม่ให้ header + detail เกิน footer start
                    // Footer start = detail start + totalDetailRowsHeight
                    // ดังนั้น max header height = footer start - detail height - header start
                    const totalDetailRowsHeightPx = (detailRowHeight * BASE_SCALE) * detailRows;
                    const footerStartPx = detailStartPx + totalDetailRowsHeightPx;
                    const maxHeaderHeightPx = Math.max(minHeightPx, footerStartPx - detailHeightPx - headerStartPx);
                    
                    const clampedHeightPx = Math.min(newHeightPx, maxHeaderHeightPx);
                    const newHeightUnits = clampedHeightPx / BASE_SCALE;
                    setBandHeights(prev => ({ ...prev, header: newHeightUnits }));
                }
                return;
            }
            
            // 3. Object Dragging
            if (dragState && selectedId) {
                const currentSvgRef = dragState.svgRef || svgRef.current;
                if (!currentSvgRef) return;
                
                const zoomFactor = zoomLevel / 100;
                const dx = (e.clientX - dragState.startX) / zoomFactor;
                const dy = (e.clientY - dragState.startY) / zoomFactor;
                
                // Convert screen pixels back to FRM units
                let deltaXUnits = dx / BASE_SCALE;
                let deltaYUnits = dy / BASE_SCALE;
                
                // Shift+Drag: Constrain movement to 90-degree angles (horizontal or vertical only)
                if (e.shiftKey) {
                    // ตรวจสอบว่า movement ในทิศทางไหนมากกว่า
                    const absDeltaX = Math.abs(deltaXUnits);
                    const absDeltaY = Math.abs(deltaYUnits);
                    
                    // ถ้ายังไม่มี constrained direction ให้เลือกทิศทางที่เคลื่อนไหวมากกว่า
                    if (!dragState.constrainedDirection) {
                        if (absDeltaX >= absDeltaY) {
                            // Constrain แนวแกน Y (แนวนอน) - เลือก horizontal เมื่อเท่ากัน
                            deltaYUnits = 0;
                            // Update dragState เพื่อจำ direction ไว้สำหรับการ drag ครั้งนี้
                            setDragState(prev => ({ ...prev, constrainedDirection: 'horizontal' }));
                        } else {
                            // Constrain แนวแกน X (แนวตั้ง)
                            deltaXUnits = 0;
                            setDragState(prev => ({ ...prev, constrainedDirection: 'vertical' }));
                        }
                    } else {
                        // ถ้ามี constrained direction แล้ว ให้ใช้ direction นั้น
                        if (dragState.constrainedDirection === 'horizontal') {
                            deltaYUnits = 0; // ย้ายแค่แนวแกน X (แนวนอน)
                        } else {
                            deltaXUnits = 0; // ย้ายแค่แนวแกน Y (แนวตั้ง)
                        }
                    }
                } else {
                    // ถ้าไม่ได้กด Shift ให้ลบ constrained direction
                    if (dragState.constrainedDirection) {
                        setDragState(prev => {
                            const { constrainedDirection, ...rest } = prev;
                            return rest;
                        });
                    }
                }
                
                // Update object position in frmData
                // เก็บเป็น float ระหว่างแก้ไข เพื่อความแม่นยำ (จะ round เฉพาะตอน save)
                const newX = dragState.originalX + deltaXUnits;
                const newY = dragState.originalY + deltaYUnits;
                
                // Determine which frmData to update (split mode or single mode)
                const targetFrmData = dragState.side === 'left' ? leftFrmData : dragState.side === 'right' ? rightFrmData : frmData;
                const setTargetFrmData = dragState.side === 'left' ? setLeftFrmData : dragState.side === 'right' ? setRightFrmData : setFrmData;
                
                // Update frmData state
                setTargetFrmData(prev => {
                    if (!prev) return prev;
                    
                    const newBands = { ...prev.bands };
                    const band = newBands[dragState.band];
                    
                    if (band && band.objects) {
                        const objIndex = band.objects.findIndex(o => o._uniqueId === selectedId);
                        
                        if (objIndex !== -1) {
                            const updatedObjects = [...band.objects];
                            const obj = { ...updatedObjects[objIndex] };
                            
                            // Update position based on object type
                            if (obj.type === 'line') {
                                const dx = newX - obj.x1;
                                const dy = newY - obj.y1;
                                obj.x1 = newX;
                                obj.y1 = newY;
                                obj.x2 += dx;
                                obj.y2 += dy;
                            } else if (obj.type === 'rectangle' || obj.type === 'text' || obj.type === 'compute') {
                                obj.x = newX;
                                obj.y = newY;
                            }
                            
                            updatedObjects[objIndex] = obj;
                            newBands[dragState.band] = { ...band, objects: updatedObjects };
                        }
                    }
                    
                    return { ...prev, bands: newBands };
                });
            }

            // 4. Resize Handling
            if (resizeState && selectedId) {
                const currentSvgRef = resizeState.svgRef || svgRef.current;
                if (!currentSvgRef) return;
                
                const zoomFactor = zoomLevel / 100;
                const dx = (e.clientX - resizeState.startX) / zoomFactor;
                const dy = (e.clientY - resizeState.startY) / zoomFactor;
                
                const deltaXUnits = dx / BASE_SCALE;
                const deltaYUnits = dy / BASE_SCALE;
                
                // Determine which frmData to update (split mode or single mode)
                const targetFrmData = resizeState.side === 'left' ? leftFrmData : resizeState.side === 'right' ? rightFrmData : frmData;
                const setTargetFrmData = resizeState.side === 'left' ? setLeftFrmData : resizeState.side === 'right' ? setRightFrmData : setFrmData;
                
                setTargetFrmData(prev => {
                    if (!prev) return prev;
                    
                    const newBands = { ...prev.bands };
                    const band = newBands[resizeState.band];
                    
                    if (band && band.objects) {
                        const objIndex = band.objects.findIndex(o => o._uniqueId === selectedId);
                        
                        if (objIndex !== -1) {
                            const updatedObjects = [...band.objects];
                            const obj = { ...updatedObjects[objIndex] };
                            
                            // Handle Line Length Resize (คงแนวเดิม - แนวนอน/ตั้ง)
                            if (obj.type === 'line' && (resizeState.handle === 'line_start' || resizeState.handle === 'line_end')) {
                                if (resizeState.isHorizontal) {
                                    // แนวนอน: ปรับเฉพาะ x, บังคับ y ให้เท่ากัน
                                    // เก็บเป็น float ระหว่างแก้ไข เพื่อความแม่นยำ (จะ round เฉพาะตอน save)
                                    if (resizeState.handle === 'line_end') {
                                        // ปรับที่ end
                                    obj.x2 = resizeState.originalX2 + deltaXUnits;
                                    obj.y2 = resizeState.originalY1; // คงที่เท่ากับ y1
                        } else {
                                        // ปรับที่ start
                                        obj.x1 = resizeState.originalX1 + deltaXUnits;
                                        obj.y1 = resizeState.originalY2; // คงที่เท่ากับ y2
                                    }
                                } else {
                                    // แนวตั้ง: ปรับเฉพาะ y, บังคับ x ให้เท่ากัน
                                    // เก็บเป็น float ระหว่างแก้ไข เพื่อความแม่นยำ (จะ round เฉพาะตอน save)
                                    if (resizeState.handle === 'line_end') {
                                        // ปรับที่ end
                                    obj.x2 = resizeState.originalX1; // คงที่เท่ากับ x1
                                    obj.y2 = resizeState.originalY2 + deltaYUnits;
                                    } else {
                                        // ปรับที่ start
                                        obj.x1 = resizeState.originalX1; // คงที่เท่ากับ x2
                                        obj.y1 = resizeState.originalY1 + deltaYUnits;
                                    }
                                }
                            }
                            // Handle Rectangle Resize
                            else if (obj.type === 'rectangle') {
                                const handle = resizeState.handle;
                                const origW = resizeState.originalWidth;
                                const origH = resizeState.originalHeight;
                                const origX = resizeState.originalX;
                                const origY = resizeState.originalY;
                                
                                let newWidth = obj.width || 0;
                                let newHeight = obj.height || 0;
                                let newX = obj.x;
                                let newY = obj.y;
                                
                                // Similar resize logic to text/compute
                                if (handle.includes('e')) { // east (right)
                                    newWidth = Math.max(50, origW + deltaXUnits);
                                }
                                if (handle.includes('w')) { // west (left)
                                    newWidth = Math.max(50, origW - deltaXUnits);
                                    newX = origX + deltaXUnits;
                                }
                                if (handle.includes('s')) { // south (bottom)
                                    newHeight = Math.max(50, origH + deltaYUnits);
                                }
                                if (handle.includes('n')) { // north (top)
                                    newHeight = Math.max(50, origH - deltaYUnits);
                                    newY = origY + deltaYUnits;
                                }
                                
                                obj.width = Math.round(newWidth);
                                obj.height = Math.round(newHeight);
                                obj.x = Math.round(newX);
                                obj.y = Math.round(newY);
                            }
                            // Handle Text/Compute Resize
                            else if (obj.type === 'text' || obj.type === 'compute') {
                                const handle = resizeState.handle;
                                const origW = resizeState.originalWidth;
                                const origH = resizeState.originalHeight;
                                const origX = resizeState.originalX;
                                const origY = resizeState.originalY;
                                
                                let newWidth = obj.width || 0;
                                let newHeight = obj.height || 0;
                                let newX = obj.x || 0;
                                let newY = obj.y || 0;
                                
                                // Calculate based on handle position
                                // เก็บเป็น float ระหว่างแก้ไข เพื่อความแม่นยำ (จะ round เฉพาะตอน save)
                                if (handle.includes('e')) { // East
                                    newWidth = (origW + dx) / BASE_SCALE;
                                }
                                if (handle.includes('w')) { // West
                                    newWidth = (origW - dx) / BASE_SCALE;
                                    newX = (origX + dx) / BASE_SCALE;
                                }
                                if (handle.includes('s')) { // South
                                    newHeight = (origH + dy) / BASE_SCALE;
                                }
                                if (handle.includes('n')) { // North
                                    newHeight = (origH - dy) / BASE_SCALE;
                                    newY = (origY + dy) / BASE_SCALE;
                                }
                                
                                // Minimum size
                                if (newWidth < 100) newWidth = 100;
                                if (newHeight < 100) newHeight = 100;
                                
                                obj.width = newWidth;
                                obj.height = newHeight;
                                obj.x = newX;
                                obj.y = newY;
                            }
                            
                            updatedObjects[objIndex] = obj;
                            newBands[resizeState.band] = { ...band, objects: updatedObjects };
                        }
                    }
                    
                    return { ...prev, bands: newBands };
                });
            }
        };

        const handleMouseUp = () => {
            setPanState(null);
            setDragState(null);
            
            setDividerDrag(null);
            setDividerExceedsBoundary(false); // Reset boundary check
            setResizeState(null);
            setBandLineResize(null); // Reset band line resize
            setBandLineHoverHandle(null); // Reset hover handle (band divider)
            setLineObjectHoverHandle(null); // Reset hover handle (line objects)
            // ไม่ reset selectedBandLine เพื่อให้ line ยังคงเลือกอยู่
            document.body.style.cursor = 'default';
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [panState, dragState, selectedId, dividerDrag, resizeState, bandLineResize, zoomLevel, layout, frmData, leftFrmData, rightFrmData, bandHeights, bandLineWidths]);

    // Get all objects from frmData
    const getAllObjects = useCallback(() => {
        if (!frmData) return [];
        
        const allObjects = [];
        Object.keys(frmData.bands).forEach(bandName => {
            const band = frmData.bands[bandName];
            if (band.objects) {
                band.objects.forEach(obj => {
                    allObjects.push({
                        id: obj._uniqueId || `${bandName}_${obj.name}_0`,
                        name: obj.name || `${obj.type}_1`,
                        type: obj.type,
                        band: bandName,
                        obj: obj
                    });
                });
            }
        });
        
        return allObjects;
    }, [frmData]);

    // Convert selected objects to FRM code
    const convertSelectedObjects = useCallback(() => {
        if (!frmData || selectedObjectsForConvert.length === 0) return;
        
        let result = '';
        selectedObjectsForConvert.forEach(objId => {
            const allObjects = getAllObjects();
            const found = allObjects.find(o => o.id === objId);
            if (found) {
                const frmCode = convertObjectToFrm(found.obj, found.band);
                result += `// Object: ${found.name} (${found.type}) - Band: ${found.band}\n${frmCode}\n`;
            }
        });
        
        setConvertedObjectsCode(result);
        setShowConvertMenu(false);
    }, [frmData, selectedObjectsForConvert, getAllObjects, convertObjectToFrm]);

    // Convert content section to FRM code with comments
    // Convert Band Definitions (header, detail, footer heights)
    const convertBandDefinitions = useCallback(() => {
        if (!bandHeights) return;
        
        let result = '';
        
        // Header comment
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
        
        // Store in state for display
        setConvertedBandCode(result);
        setShowConvertMenu(false);
    }, [bandHeights]);
    
    const convertContentSection = useCallback(() => {
        if (!frmData || !frmData.metadata || !frmData.metadata.originalSections) return;
        
        const sections = frmData.metadata.originalSections;
        let result = '';
        
        // Header comment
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
        
        // 4.5. Band Definitions (ใช้ค่าจาก bandHeights ที่ปรับแล้ว)
        result += '// ============================================\n';
        result += '// 4.5. BAND DEFINITIONS - ความสูงของ Band ต่างๆ\n';
        result += '// ============================================\n';
        result += '// หมายเหตุ: ค่าเหล่านี้มาจากการปรับ divider ในโปรแกรม\n';
        result += `header(height=${bandHeights.header} color="536870912" transparency="0" gradient.color="8421504" gradient.transparency="0" gradient.angle="0" brushmode="0" gradient.repetition.mode="0" gradient.repetition.count="0" gradient.repetition.length="100" gradient.focus="0" gradient.scale="100" gradient.spread="100" )\n`;
        result += `summary(height=0 color="536870912" transparency="0" gradient.color="8421504" gradient.transparency="0" gradient.angle="0" brushmode="0" gradient.repetition.mode="0" gradient.repetition.count="0" gradient.repetition.length="100" gradient.focus="0" gradient.scale="100" gradient.spread="100" )\n`;
        result += `footer(height=${bandHeights.footer} color="536870912" transparency="0" gradient.color="8421504" gradient.transparency="0" gradient.angle="0" brushmode="0" gradient.repetition.mode="0" gradient.repetition.count="0" gradient.repetition.length="100" gradient.focus="0" gradient.scale="100" gradient.spread="100" )\n`;
        result += `detail(height=${bandHeights.detail} color="536870912" transparency="0" gradient.color="8421504" gradient.transparency="0" gradient.angle="0" brushmode="0" gradient.repetition.mode="0" gradient.repetition.count="0" gradient.repetition.length="100" gradient.focus="0" gradient.scale="100" gradient.spread="100" height.autosize=yes )\n\n`;
        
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
        
        setConvertedContentCode(result);
        setShowConvertMenu(false);
    }, [frmData, bandHeights]);

    // Convert band (all objects in selected band) to FRM code
    const convertBand = useCallback(() => {
        if (!frmData || !selectedBandForConvert) return;
        
        let result = '';
        
        // ถ้าเลือก "rectangle" ให้ convert rectangle objects ทั้งหมดจากทุก band
        if (selectedBandForConvert === 'rectangle') {
            const allBands = ['header', 'detail', 'footer', 'foreground'];
            let totalRectangles = 0;
            let bandResults = [];
            
            // Convert rectangles from all bands
            allBands.forEach(bandName => {
                const band = frmData.bands[bandName];
                if (band && band.objects && band.objects.length > 0) {
                    const rectangles = band.objects.filter(obj => obj.type === 'rectangle');
                    
                    if (rectangles.length > 0) {
                        let bandResult = '';
                        bandResult += `// ============================================\n`;
                        bandResult += `// Band: ${bandName.toUpperCase()}\n`;
                        bandResult += `// Rectangles: ${rectangles.length}\n`;
                        bandResult += `// ============================================\n\n`;
                        
                        rectangles.forEach((obj, index) => {
                            const frmCode = convertObjectToFrm(obj, bandName);
                            bandResult += `// [${bandName.toUpperCase()}-${index + 1}] Rectangle: ${obj.name || 'unnamed'}\n`;
                            bandResult += `${frmCode}\n\n`;
                            totalRectangles++;
                        });
                        
                        bandResults.push(bandResult);
                    }
                }
            });
            
            if (totalRectangles === 0) {
                alert('ไม่พบ Rectangle objects ในไฟล์นี้');
                return;
            }
            
            // Header with total count
            result += `// ============================================\n`;
            result += `// Convert All Rectangle Objects\n`;
            result += `// Total Rectangles: ${totalRectangles}\n`;
            result += `// ============================================\n\n`;
            
            // Append all band results
            result += bandResults.join('');
        }
        // ถ้าเลือก "all" ให้ convert objects ทั้งหมดจากทุก band
        else if (selectedBandForConvert === 'all') {
            const allBands = ['header', 'detail', 'footer', 'foreground'];
            let totalObjects = 0;
            let bandResults = [];
            
            // Header
            result += `// ============================================\n`;
            result += `// Convert All Bands (All Objects)\n`;
            result += `// ============================================\n\n`;
            
            // Convert objects จากทุก band
            allBands.forEach(bandName => {
                const band = frmData.bands[bandName];
                if (band && band.objects && band.objects.length > 0) {
                    let bandResult = '';
                    bandResult += `// ============================================\n`;
                    bandResult += `// Band: ${bandName.toUpperCase()}\n`;
                    bandResult += `// Objects: ${band.objects.length}\n`;
                    bandResult += `// ============================================\n\n`;
                    
                    band.objects.forEach((obj, index) => {
                        // Convert object เป็น FRM code
                        const frmCode = convertObjectToFrm(obj, bandName);
                        bandResult += `// [${bandName.toUpperCase()}-${index + 1}] Object: ${obj.name || 'unnamed'} (${obj.type})\n`;
                        bandResult += `${frmCode}\n\n`;
                        totalObjects++;
                    });
                    
                    bandResults.push(bandResult);
                }
            });
            
            // Update total count in header
            result = `// ============================================\n`;
            result += `// Convert All Bands (All Objects)\n`;
            result += `// Total Objects: ${totalObjects}\n`;
            result += `// ============================================\n\n`;
            
            // Append all band results
            result += bandResults.join('');
        } else {
            // Convert band เดียว
            const band = frmData.bands[selectedBandForConvert];
            if (!band || !band.objects || band.objects.length === 0) {
                alert(`Band ${selectedBandForConvert} ไม่มี objects`);
                return;
            }
            
            result += `// ============================================\n`;
            result += `// Convert Band: ${selectedBandForConvert.toUpperCase()}\n`;
            result += `// Total Objects: ${band.objects.length}\n`;
            result += `// ============================================\n\n`;
            
            band.objects.forEach((obj, index) => {
                const frmCode = convertObjectToFrm(obj, selectedBandForConvert);
                result += `// [${index + 1}] Object: ${obj.name || 'unnamed'} (${obj.type})\n`;
                result += `${frmCode}\n\n`;
            });
        }
        
        setConvertedBandCode(result);
        setShowConvertMenu(false);
    }, [frmData, selectedBandForConvert, convertObjectToFrm]);

    // Load existing conditions from database
    const loadExistingConditions = useCallback(async () => {
        try {
            // ไม่ส่ง frm_file_name เพื่อแสดง unique conditions ทั้งหมดจากทุกไฟล์
            const response = await fetch(`/admin/frm-editor/conditions?unique_only=true`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setExistingConditions(data.data || { header: [], detail: [], footer: [], foreground: [] });
                    console.log('✅ Loaded existing conditions:', data.total || 0, 'total');
                } else {
                    console.error('❌ Failed to load conditions:', data.message || 'Unknown error');
                    // ตั้งค่า empty state แทนที่จะไม่แสดงอะไร
                    setExistingConditions({ header: [], detail: [], footer: [], foreground: [] });
                }
            } else {
                const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
                console.error('❌ API Error:', response.status, errorData.message || 'Unknown error');
                // ตั้งค่า empty state แทนที่จะไม่แสดงอะไร
                setExistingConditions({ header: [], detail: [], footer: [], foreground: [] });
            }
        } catch (error) {
            console.error('❌ Error loading existing conditions:', error);
            // ตั้งค่า empty state แทนที่จะไม่แสดงอะไร
            setExistingConditions({ header: [], detail: [], footer: [], foreground: [] });
        }
    }, []);

    // Scan conditional attributes from current FRM data
    const scanConditions = useCallback(async () => {
        if (!frmData || !originalFileName) {
            alert('กรุณาโหลดไฟล์ FRM ก่อน');
            return;
        }

        setIsScanning(true);
        setScanResult(null);

        try {
            const response = await fetch('/admin/frm-editor/scan-conditions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
                body: JSON.stringify({
                    frm_file_name: originalFileName,
                    frm_data: frmData,
                    save_option: 'scan_only', // ยังไม่บันทึก แค่สแกนก่อน
                }),
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setScanResult(data);
                } else {
                    alert('เกิดข้อผิดพลาด: ' + (data.message || 'ไม่ทราบสาเหตุ'));
                }
            } else {
                const errorData = await response.json();
                alert('เกิดข้อผิดพลาด: ' + (errorData.message || 'ไม่ทราบสาเหตุ'));
            }
        } catch (error) {
            console.error('Error scanning conditions:', error);
            alert('เกิดข้อผิดพลาดในการสแกน: ' + error.message);
        } finally {
            setIsScanning(false);
        }
    }, [frmData, originalFileName]);

    // Save scanned conditions to database
    const saveScannedConditions = useCallback(async () => {
        if (!frmData || !originalFileName || !scanResult) {
            alert('ไม่มีข้อมูลที่จะบันทึก');
            return;
        }

        try {
            const response = await fetch('/admin/frm-editor/scan-conditions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
                body: JSON.stringify({
                    frm_file_name: originalFileName,
                    frm_data: frmData,
                    save_option: saveOption,
                }),
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    alert(`บันทึกสำเร็จ!\n- เงื่อนไขใหม่: ${data.summary.new} รายการ\n- ซ้ำ: ${data.summary.duplicate} รายการ\n- อัปเดต: ${data.summary.updated} รายการ`);
                    // โหลดเงื่อนไขใหม่
                    await loadExistingConditions();
                    // สแกนใหม่เพื่อแสดงผลลัพธ์ล่าสุด
                    await scanConditions();
                } else {
                    alert('เกิดข้อผิดพลาด: ' + (data.message || 'ไม่ทราบสาเหตุ'));
                }
            } else {
                const errorData = await response.json();
                alert('เกิดข้อผิดพลาด: ' + (errorData.message || 'ไม่ทราบสาเหตุ'));
            }
        } catch (error) {
            console.error('Error saving conditions:', error);
            alert('เกิดข้อผิดพลาดในการบันทึก: ' + error.message);
        }
    }, [frmData, originalFileName, scanResult, saveOption, loadExistingConditions, scanConditions]);

    // Close Add Menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (showAddMenu && !e.target.closest('.add-menu-container')) {
                setShowAddMenu(false);
            }
            if (showCopyMenu && !e.target.closest('.copy-menu-container')) {
                setShowCopyMenu(false);
            }
            if (showConvertMenu && !e.target.closest('.convert-menu-container')) {
                setShowConvertMenu(false);
            }
        };

        if (showAddMenu || showCopyMenu || showConvertMenu) {
            document.addEventListener('click', handleClickOutside);
            return () => {
                document.removeEventListener('click', handleClickOutside);
            };
        }
    }, [showAddMenu, showCopyMenu, showConvertMenu]);

    // Ctrl+Scroll Zoom in Workspace (Prevent Browser Zoom) - Zoom to mouse position
    useEffect(() => {
        const handleWheel = (e) => {
            // Only zoom when Ctrl is pressed and mouse is in workspace
            if (!e.ctrlKey) return;
            
            const workspace = containerRef.current;
            if (!workspace) return;
            
            // Check if mouse is inside workspace
            const rect = workspace.getBoundingClientRect();
            const isInsideWorkspace = 
                e.clientX >= rect.left && 
                e.clientX <= rect.right && 
                e.clientY >= rect.top && 
                e.clientY <= rect.bottom;
            
            if (isInsideWorkspace) {
                e.preventDefault(); // Prevent browser zoom
                
                // Calculate zoom delta
                const delta = e.deltaY > 0 ? -5 : 5; // Zoom out/in (smaller steps for smoother zoom)
                const newZoom = Math.max(80, Math.min(200, zoomLevel + delta));
                
                if (newZoom !== zoomLevel) {
                    // Calculate mouse position relative to workspace
                    const mouseX = e.clientX - rect.left;
                    const mouseY = e.clientY - rect.top;
                    
                    // Get current scroll position
                    const scrollLeft = workspace.scrollLeft;
                    const scrollTop = workspace.scrollTop;
                    
                    // Calculate the point in the scaled content that the mouse is pointing at
                    // Before zoom: point = (scrollLeft + mouseX) / oldZoom
                    // After zoom: we want scrollLeft + mouseX = point * newZoom
                    const contentX = (scrollLeft + mouseX) / (zoomLevel / 100);
                    const contentY = (scrollTop + mouseY) / (zoomLevel / 100);
                    
                    // Set new zoom first
                setZoomLevel(newZoom);
                    
                    // Adjust scroll position to keep mouse point in same place
                    // Use setTimeout to ensure zoom has been applied
                    setTimeout(() => {
                        const newScrollLeft = contentX * (newZoom / 100) - mouseX;
                        const newScrollTop = contentY * (newZoom / 100) - mouseY;
                        
                        workspace.scrollLeft = Math.max(0, newScrollLeft);
                        workspace.scrollTop = Math.max(0, newScrollTop);
                    }, 0);
                }
            }
        };

        const workspace = containerRef.current;
        if (workspace) {
            workspace.addEventListener('wheel', handleWheel, { passive: false });
            return () => {
                workspace.removeEventListener('wheel', handleWheel);
            };
        }
    }, [zoomLevel]);

    // --- Renderers ---

    // Render Resize Handles for Text/Compute (8 handles: corners + edges)
    const renderResizeHandles = (x, y, width, height, uniqueId, band, side = null, svgRef = null) => {
        const handleSize = 8;
        const handles = [
            { pos: 'nw', cx: x, cy: y, cursor: 'nw-resize' },
            { pos: 'n', cx: x + width / 2, cy: y, cursor: 'n-resize' },
            { pos: 'ne', cx: x + width, cy: y, cursor: 'ne-resize' },
            { pos: 'e', cx: x + width, cy: y + height / 2, cursor: 'e-resize' },
            { pos: 'se', cx: x + width, cy: y + height, cursor: 'se-resize' },
            { pos: 's', cx: x + width / 2, cy: y + height, cursor: 's-resize' },
            { pos: 'sw', cx: x, cy: y + height, cursor: 'sw-resize' },
            { pos: 'w', cx: x, cy: y + height / 2, cursor: 'w-resize' }
        ];

        return handles.map(h => (
            <circle
                key={`handle_${uniqueId}_${h.pos}`}
                cx={h.cx}
                cy={h.cy}
                r={handleSize / 2}
                fill="white"
                stroke="blue"
                strokeWidth="2"
                style={{ cursor: h.cursor }}
                onMouseDown={(e) => {
                            e.stopPropagation();
                    setResizeState({
                        id: uniqueId,
                        band,
                        handle: h.pos,
                        startX: e.clientX,
                        startY: e.clientY,
                        originalX: x,
                        originalY: y,
                        originalWidth: width,
                        originalHeight: height,
                        side: side,
                        svgRef: svgRef
                    });
                    document.body.style.cursor = h.cursor;
                }}
            />
        ));
    };

    // Render Line Endpoint Handle (สำหรับดึงความยาว - คงแนวเดิม)
    const renderLineHandle = (x, y, uniqueId, band, obj, handleType, side, svgRef) => {
        const handleSize = 10;
        const isHorizontal = Math.abs(obj.x2 - obj.x1) >= Math.abs(obj.y2 - obj.y1);
        const isHovered = lineObjectHoverHandle?.uniqueId === uniqueId && lineObjectHoverHandle?.handle === handleType;
        
        return (
            <circle
                cx={x} cy={y} r={handleSize / 2}
                fill="white" stroke="red" strokeWidth={isHovered ? "3" : "2"}
                style={{ cursor: isHorizontal ? 'ew-resize' : 'ns-resize' }}
                onMouseDown={(e) => {
        e.stopPropagation();
                    setResizeState({
                        id: uniqueId,
                        band,
                        handle: handleType === 'start' ? 'line_start' : 'line_end',
                        startX: e.clientX,
                        startY: e.clientY,
                        originalX1: obj.x1,
                        originalY1: obj.y1,
                        originalX2: obj.x2,
                        originalY2: obj.y2,
                        isHorizontal,
                        side: side,
                        svgRef: svgRef
                    });
                    document.body.style.cursor = isHorizontal ? 'ew-resize' : 'ns-resize';
                }}
                onMouseEnter={() => {
                    setLineObjectHoverHandle({ uniqueId, handle: handleType });
                }}
                onMouseLeave={() => {
                    setLineObjectHoverHandle(null);
                }}
            />
        );
    };

    const renderObject = (obj, bandName, rowIndex = 0, uniqueId = null, bandOffset = null, bandVis = null, layoutVis = null, selId = null, setSelId = null, editObj = null, setEditObj = null, dragSt = null, resizeSt = null, fontScl = null, textMT = null, detailRH = null, side = null, svgRef = null, panMd = null, bandOffs = null, layoutVisFull = null, paneFrmData = null) => {
        // Use provided parameters or fallback to component state
        const finalUniqueId = uniqueId || getObjectId(obj, bandName, rowIndex);
        const finalSelectedId = selId !== null ? selId : selectedId;
        const finalSetSelectedId = setSelId || setSelectedId;
        const finalEditingObject = editObj !== null ? editObj : editingObject;
        const finalSetEditingObject = setEditObj || setEditingObject;
        const finalDragState = dragSt !== null ? dragSt : dragState;
        const finalResizeState = resizeSt !== null ? resizeSt : resizeState;
        const finalFontScale = fontScl !== null ? fontScl : fontScale;
        const finalTextMarginTop = textMT !== null ? textMT : textMarginTop;
        const finalDetailRowHeight = detailRH !== null ? detailRH : detailRowHeight;
        const finalBandOffset = bandOffset || (bandOffs ? bandOffs[bandName] : bandOffsets[bandName]);
        const finalBandVisibility = bandVis || bandVisibility[bandName];
        const finalLayoutVisibility = layoutVis || (layoutVisFull ? layoutVisFull[bandName] : layoutVisibility[bandName]);
        const finalPanMode = panMd !== null ? panMd : panMode;
        
        // Use paneFrmData if provided (for split mode), otherwise use component state frmData
        const finalFrmData = paneFrmData || frmData;
        
        const isSelected = finalSelectedId === finalUniqueId;
        
        // Calculate Y Offset based on Band
        // Objects coordinates ใน FRM file เป็น relative to band top-left (ไม่ใช่ absolute)
        // ตัวอย่าง: line(band=header x1="26" y1="0" ...) หมายถึง y1=0 ที่ top ของ header band
        const fallbackBandOffsets = bandOffs || bandOffsets;
        const bandTop = finalBandOffset?.top || fallbackBandOffsets[bandName]?.top || 0;
        const bandLeft = finalBandOffset?.left || fallbackBandOffsets[bandName]?.left || layout.formLeft;
        
        // Add Row Offset for Detail band only
        // Foreground objects overlay on ALL bands (header, detail, footer), so no row offset needed
        // Detail objects: rowIndex 0 = first row, no offset needed
        let yOffsetPx = bandTop;
        if (bandName === 'detail' && rowIndex > 0) {
            const rowHeightPx = (detailRH !== null ? detailRH : detailRowHeight) * BASE_SCALE;
            yOffsetPx += (rowIndex * rowHeightPx);
        }

        // Object coordinates ใน FRM file เป็น relative to band top-left
        // X = Band_Left + (Obj_X * Scale)
        // Y = Band_Top + Row_Offset + (Obj_Y * Scale)
        const x = bandLeft + (obj.x * BASE_SCALE);
        const y = yOffsetPx + (obj.y * BASE_SCALE);
        
        // สำหรับ line objects ใช้ coordinates เดียวกัน
        const contentLeft = bandLeft;
        const contentTop = yOffsetPx;
        
        if (obj.type === 'line') {
            // Line coordinates ใน FRM file เป็น relative to band top-left
            const x1 = bandLeft + (obj.x1 * BASE_SCALE);
            const y1 = yOffsetPx + (obj.y1 * BASE_SCALE);
            const x2 = bandLeft + (obj.x2 * BASE_SCALE);
            const y2 = yOffsetPx + (obj.y2 * BASE_SCALE);
            
            // Calculate bounding box for line
            const minX = Math.min(x1, x2);
            const minY = Math.min(y1, y2);
            const lineWidth = Math.abs(x2 - x1) || 10; // Minimum 10px for vertical lines
            const lineHeight = Math.abs(y2 - y1) || 10; // Minimum 10px for horizontal lines
            
            // Check if layout should be visible
            const fallbackLayoutVisibility = layoutVisFull || layoutVisibility;
            const showLayout = finalLayoutVisibility && finalLayoutVisibility[obj.type];
            
            // Hit area margin และ handle hit area
            const HIT_AREA_MARGIN = 10; // margin สำหรับ hit area (px)
            const HANDLE_HIT_AREA = 15; // พื้นที่คลิก handle (px)
            const isHorizontal = Math.abs(obj.x2 - obj.x1) >= Math.abs(obj.y2 - obj.y1);
            const hoverHandle = lineObjectHoverHandle?.uniqueId === finalUniqueId ? lineObjectHoverHandle.handle : null;

        return (
                <g key={finalUniqueId}>
                    {/* Visual Line */}
                    <line
                        x1={x1} y1={y1} x2={x2} y2={y2}
                        stroke={isSelected ? 'red' : 'black'}
                        strokeWidth={(obj.strokeWidth || 26) * STROKE_SCALE}
                        pointerEvents="none"
                    />
                    
                    {/* Hit Area (invisible rect สำหรับคลิก line) */}
                    <rect
                        x={minX - HIT_AREA_MARGIN}
                        y={minY - HIT_AREA_MARGIN}
                        width={lineWidth + (HIT_AREA_MARGIN * 2)}
                        height={lineHeight + (HIT_AREA_MARGIN * 2)}
                        fill="transparent"
                        onClick={(e) => { 
                            e.stopPropagation();
                            finalSetSelectedId(finalUniqueId);
                            finalSetEditingObject({ obj: { ...obj }, band: bandName, rowIndex, uniqueId: finalUniqueId });
                        }}
                        style={{ cursor: 'pointer' }}
                        onMouseDown={(e) => {
                            if (!finalPanMode) {
                                e.stopPropagation();
                                
                                // ตรวจสอบว่า mouse อยู่ที่ handle หรือไม่
                                if (svgRef && svgRef.current) {
                                    const svgRect = svgRef.current.getBoundingClientRect();
                                    const zoomFactor = zoomLevel / 100;
                                    const mouseXInSvg = (e.clientX - svgRect.left) / zoomFactor;
                                    const mouseYInSvg = (e.clientY - svgRect.top) / zoomFactor;
                                    
                                    // ตรวจสอบว่า mouse อยู่ที่ handle start หรือ end
                                    const distToStart = Math.sqrt(Math.pow(mouseXInSvg - x1, 2) + Math.pow(mouseYInSvg - y1, 2));
                                    const distToEnd = Math.sqrt(Math.pow(mouseXInSvg - x2, 2) + Math.pow(mouseYInSvg - y2, 2));
                                    
                                    if (distToStart < HANDLE_HIT_AREA) {
                                        // คลิกที่ handle start
                                        setResizeState({
                                            id: finalUniqueId,
                                            band: bandName,
                                            handle: 'line_start',
                                            startX: e.clientX,
                                            startY: e.clientY,
                                            originalX1: obj.x1,
                                            originalY1: obj.y1,
                                            originalX2: obj.x2,
                                            originalY2: obj.y2,
                                            isHorizontal,
                                            side: side,
                                            svgRef: svgRef
                                        });
                                        document.body.style.cursor = isHorizontal ? 'ew-resize' : 'ns-resize';
                                    } else if (distToEnd < HANDLE_HIT_AREA) {
                                        // คลิกที่ handle end
                                        setResizeState({
                                            id: finalUniqueId,
                                            band: bandName,
                                            handle: 'line_end',
                                            startX: e.clientX,
                                            startY: e.clientY,
                                            originalX1: obj.x1,
                                            originalY1: obj.y1,
                                            originalX2: obj.x2,
                                            originalY2: obj.y2,
                                            isHorizontal,
                                            side: side,
                                            svgRef: svgRef
                                        });
                                        document.body.style.cursor = isHorizontal ? 'ew-resize' : 'ns-resize';
                                    } else if (isSelected) {
                                        // คลิกที่ส่วนอื่นของ line → ย้าย line
                                setDragState({ 
                                            id: finalUniqueId, 
                                    band: bandName, 
                                    rowIndex,
                                    startX: e.clientX, 
                                    startY: e.clientY,
                                    originalX: obj.x1,
                                            originalY: obj.y1,
                                            side: side,
                                            svgRef: svgRef
                                });
                                document.body.style.cursor = 'move';
                                    }
                                }
                            }
                        }}
                        onMouseMove={(e) => {
                            if (svgRef && svgRef.current && !finalResizeState && !finalDragState) {
                                const svgRect = svgRef.current.getBoundingClientRect();
                                const zoomFactor = zoomLevel / 100;
                                const mouseXInSvg = (e.clientX - svgRect.left) / zoomFactor;
                                const mouseYInSvg = (e.clientY - svgRect.top) / zoomFactor;
                                
                                const distToStart = Math.sqrt(Math.pow(mouseXInSvg - x1, 2) + Math.pow(mouseYInSvg - y1, 2));
                                const distToEnd = Math.sqrt(Math.pow(mouseXInSvg - x2, 2) + Math.pow(mouseYInSvg - y2, 2));
                                
                                if (distToStart < HANDLE_HIT_AREA) {
                                    setLineObjectHoverHandle({ uniqueId: finalUniqueId, handle: 'start' });
                                    document.body.style.cursor = isHorizontal ? 'ew-resize' : 'ns-resize';
                                } else if (distToEnd < HANDLE_HIT_AREA) {
                                    setLineObjectHoverHandle({ uniqueId: finalUniqueId, handle: 'end' });
                                    document.body.style.cursor = isHorizontal ? 'ew-resize' : 'ns-resize';
                                } else {
                                    setLineObjectHoverHandle(null);
                                    document.body.style.cursor = isSelected ? 'move' : 'pointer';
                                }
                            }
                        }}
                        onMouseLeave={() => {
                            if (!finalResizeState && !finalDragState) {
                                setLineObjectHoverHandle(null);
                                document.body.style.cursor = 'default';
                            }
                        }}
                    />
                    
                    {/* Bounding Box (visible based on layoutVisibility OR when selected) */}
                    {(showLayout || isSelected) && (
                <rect
                                x={minX - 5} y={minY - 5}
                                width={lineWidth + 10} height={lineHeight + 10}
                    fill="none"
                                stroke={isSelected ? 'blue' : 'rgba(200, 200, 200, 0.3)'}
                                strokeWidth={isSelected ? '1' : '1'}
                                strokeDasharray={isSelected ? '3' : '2'}
                                pointerEvents="none"
                            />
                    )}
                    
                    {/* Handles for resizing length (only when selected) */}
                    {isSelected && (
                        <>
                            {renderLineHandle(x1, y1, finalUniqueId, bandName, obj, 'start', side, svgRef)}
                            {renderLineHandle(x2, y2, finalUniqueId, bandName, obj, 'end', side, svgRef)}
                        </>
                    )}
            </g>
        );
        }
        
        if (obj.type === 'text' || obj.type === 'compute') {
            // fontSize เก็บเป็นค่าบวก (12) - ใช้โดยตรง
            // Fix Font Size: Dynamic scale based on user input
            const fontSize = (obj.fontSize || 10) * finalFontScale; 
            
            // Apply User-defined Text Top Margin (in pixels)
            // Note: This shifts text DOWN relative to lines
            const textY = y + finalTextMarginTop;
            
            // Alignment Handling
            // 0,1 = Left, 2 = Center, 3 = Right
            const alignment = obj.alignment || 1; 
            
            let textAnchor = 'start';
            let finalX = x;
            
            if (alignment === 2) {
                // Center
                textAnchor = 'middle';
                if (obj.width) {
                    finalX = x + ((obj.width * BASE_SCALE) / 2);
                }
            } else if (alignment === 3) {
                // Right
                textAnchor = 'end';
                if (obj.width) {
                    finalX = x + (obj.width * BASE_SCALE);
                }
            }
            // else 0 or 1 is Left (Default)

            // Split text by newline for multi-line support
            const content = obj.text || obj.name || obj.expression;
            const lines = content ? content.toString().split('\n') : [];
            
            // Calculate minimum required dimensions based on fontSize and content
            // Font size in FRM units (before scaling)
            const fontSizeInUnits = obj.fontSize || 10;
            // Line height in FRM units (typically 1.2-1.5× fontSize)
            const lineHeightInUnits = fontSizeInUnits * 1.5;
            // Minimum height needed for all lines
            const minHeightInUnits = lines.length > 0 ? lines.length * lineHeightInUnits : lineHeightInUnits;
            
            // Bounding Box: Use the larger of original height or calculated minimum height
            // This ensures layout is always large enough for the text
            const originalHeight = (obj.height || 0);
            const calculatedMinHeight = minHeightInUnits;
            const effectiveHeight = Math.max(originalHeight, calculatedMinHeight);
            
            // For width: Use original width, but ensure it's at least fontSize (for single character)
            const originalWidth = (obj.width || 0);
            const minWidth = fontSizeInUnits * 0.8; // Minimum width for single character
            const effectiveWidth = Math.max(originalWidth, minWidth);
            
            // Convert to pixels for rendering
            const rectWidth = effectiveWidth * BASE_SCALE || 100;
            const rectHeight = effectiveHeight * BASE_SCALE || fontSize * 1.5;

            // Check if layout should be visible
            const fallbackLayoutVisibility = layoutVisFull || layoutVisibility;
            const showLayout = finalLayoutVisibility && finalLayoutVisibility[obj.type];

        return (
                <g key={finalUniqueId}>
                    {/* Bounding Box (show based on layoutVisibility OR when selected) */}
                    {(showLayout || isSelected) && (
                <rect
                            x={x} 
                            y={textY}
                    width={rectWidth}
                    height={rectHeight}
                            fill={isSelected ? 'rgba(59, 130, 246, 0.1)' : 'none'}
                            stroke={isSelected ? 'blue' : 'rgba(200, 200, 200, 0.3)'}
                    strokeWidth={isSelected ? 2 : 1}
                            strokeDasharray={isSelected ? '0' : '2'}
                            pointerEvents="none"
                        />
                    )}
                    
                    {/* Text Content - Now clickable */}
                    <text
                        x={finalX} 
                        y={textY + fontSize * 0.8} // Base Y + Text Margin + Baseline correction
                        fontSize={fontSize}
                        textAnchor={textAnchor}
                        fill={isSelected ? 'red' : 'black'}
                        fontFamily="Tahoma, Sarabun, sans-serif"
                        onClick={(e) => { 
                                e.stopPropagation();
                            finalSetSelectedId(finalUniqueId);
                            finalSetEditingObject({ obj: { ...obj }, band: bandName, rowIndex, uniqueId: finalUniqueId });
                        }}
                            onMouseDown={(e) => {
                            if (!finalPanMode && isSelected) {
                                e.stopPropagation();
                                setDragState({ 
                                    id: finalUniqueId, 
                                    band: bandName, 
                                    rowIndex,
                                    startX: e.clientX, 
                                    startY: e.clientY,
                                    originalX: obj.x,
                                    originalY: obj.y,
                                    side: side,
                                    svgRef: svgRef
                                });
                                document.body.style.cursor = 'move';
                            }
                        }}
                        className="cursor-pointer hover:fill-blue-500 select-none"
                        style={{ whiteSpace: 'pre' }}
                    >
                        {lines.map((line, index) => (
                        <tspan
                            key={index}
                                x={finalX} 
                                dy={index === 0 ? 0 : '1.2em'} // First line 0 offset, others shift down
                        >
                            {line}
                        </tspan>
                    ))}
                </text>
                    
                    {/* Resize Handles (when selected) */}
                    {isSelected && renderResizeHandles(x, textY, rectWidth, rectHeight, finalUniqueId, bandName, side, svgRef)}
            </g>
        );
        }
        
        if (obj.type === 'rectangle') {
            const rectWidth = (obj.width || 100) * BASE_SCALE;
            const rectHeight = (obj.height || 50) * BASE_SCALE;
            
            // Convert pen color from FRM format (decimal) to hex
            // penColor = 0 means black, use the value from object or default to 0 (black)
            const penColor = obj.penColor !== undefined ? obj.penColor : 0;
            const brushColor = obj.brushColor !== undefined ? obj.brushColor : 16777215; // White
            
            // Convert decimal color to hex (PowerBuilder uses BGR format)
            const hexColor = (color) => {
                if (color === undefined || color === null || color === '0' || color === 0) return '#000000'; // Black
                const num = parseInt(color);
                if (isNaN(num)) return '#000000';
                const r = (num & 0xFF);
                const g = ((num >> 8) & 0xFF);
                const b = ((num >> 16) & 0xFF);
                return `#${[r, g, b].map(c => c.toString(16).padStart(2, '0')).join('')}`;
            };
            
            const penColorHex = hexColor(penColor);
            const brushColorHex = hexColor(brushColor);
            // penWidth is the border thickness, use penWidth from object or default to 26
            // Note: brush.hatch is for fill pattern, not border thickness
            // Ensure penWidth is at least 1px to make border visible
            const penWidthValue = obj.penWidth !== undefined && obj.penWidth !== null ? obj.penWidth : 26;
            const penWidth = Math.max(1, penWidthValue * STROKE_SCALE); // Ensure minimum 1px
            
            // Check if layout should be visible
            const fallbackLayoutVisibility = layoutVisFull || layoutVisibility;
            const showLayout = finalLayoutVisibility && finalLayoutVisibility[obj.type];
            
            return (
                <g key={finalUniqueId}>
                    {/* Rectangle Object */}
                    <rect
                        x={x}
                        y={y}
                        width={rectWidth}
                        height={rectHeight}
                        fill={brushColorHex}
                        stroke={penColorHex}
                        strokeWidth={Math.max(1, penWidth)} // Ensure minimum 1px for visibility
                        fillOpacity={0.3}
                        strokeOpacity={1}
                        onClick={(e) => { 
                            e.stopPropagation(); 
                            finalSetSelectedId(finalUniqueId);
                            finalSetEditingObject({ obj: { ...obj }, band: bandName, rowIndex, uniqueId: finalUniqueId });
                        }}
                        onMouseDown={(e) => {
                            if (!finalPanMode) {
                                e.stopPropagation();
                                // Select if not selected, or start dragging if already selected
                                if (!isSelected) {
                                    finalSetSelectedId(finalUniqueId);
                                } else {
                                    setDragState({
                                        id: finalUniqueId,
                                        band: bandName,
                                        rowIndex,
                                        startX: e.clientX,
                                        startY: e.clientY,
                                        originalX: obj.x,
                                        originalY: obj.y,
                                        side: side,
                                        svgRef: svgRef
                                    });
                                    document.body.style.cursor = 'move';
                                }
                            }
                        }}
                        className="cursor-pointer hover:opacity-80"
                    />
                    {/* Bounding Box (show based on layoutVisibility OR when selected) */}
                    {(showLayout || isSelected) && (
                        <rect
                            x={x - 2}
                            y={y - 2}
                            width={rectWidth + 4}
                            height={rectHeight + 4}
                            fill="none"
                            stroke={isSelected ? 'blue' : 'rgba(200, 200, 200, 0.3)'}
                            strokeWidth={isSelected ? 2 : 1}
                            strokeDasharray={isSelected ? '0' : '2'}
                            pointerEvents="none"
                        />
                    )}
                    {/* Resize Handles (when selected) */}
                    {isSelected && renderResizeHandles(x, y, rectWidth, rectHeight, finalUniqueId, bandName, side, svgRef)}
            </g>
        );
        }
        
        return null;
    };

    return (
        <AppLayout title="FRM Editor (New)">
            <Head title="FRM Editor" />
            
            <div className="flex flex-col h-screen bg-gray-100 -mt-6">
                {/* Toolbar */}
                <div className="bg-white border-b px-2 py-1 flex items-center justify-between shadow-sm z-10">
                    {/* Left Side - Title & File Info */}
                    <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-base relative overflow-hidden bg-clip-text text-transparent bg-gradient-to-r from-blue-700 via-purple-600 to-red-600">
                            FRM Editor
                            <span className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full animate-shimmer skew-x-12" style={{ backgroundSize: '200% 100%' }}></span>
                        </h3>
                        
                        {/* File Name Display */}
                        {frmData && originalFileName && (
                            <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded">
                                <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <span className="text-sm font-medium text-blue-700">{originalFileName}</span>
                            </div>
                        )}
                        
                        {/* File Input - Always visible when not loading */}
                        {!isLoading && (
                            <label className="cursor-pointer">
                                <input 
                                    type="file" 
                                    accept=".frm" 
                                    onChange={handleFileDrop} 
                                    className="hidden"
                                    key={frmData ? 'change-file' : 'initial-file'} // Force re-render to allow changing file
                                />
                                <span className="px-3 py-1 bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded text-sm cursor-pointer transition-colors">
                                    {frmData ? '🔄 เปลี่ยนไฟล์' : '📁 เลือกไฟล์'}
                                </span>
                            </label>
                        )}
                        
                    {isLoading && (
                            <div className="flex items-center gap-2">
                                <div className="animate-pulse flex items-center gap-2">
                                    <div className="h-6 w-24 bg-gray-300 rounded"></div>
                                    <div className="h-3 w-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                                </div>
                                <span className="text-sm text-gray-600">กำลังโหลดไฟล์...</span>
                            </div>
                        )}
                    </div>
                        
                    {/* Right Side - All Tools */}
                    <div className="flex items-center gap-1">
                    {frmData && (
                            <>
                                {/* Undo/Redo Buttons - Icon Only */}
                                <div className="flex items-center gap-0.5 mr-1">
                                    <button
                                        onClick={handleUndo}
                                        disabled={undoStack.length === 0}
                                        className={`px-2 py-1 rounded text-base ${
                                            undoStack.length === 0
                                                ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-800'
                                        }`}
                                        title={`Undo (Ctrl+Z) - ${undoStack.length} steps`}
                                    >
                                        ↶
                                    </button>
                                    <button
                                        onClick={handleRedo}
                                        disabled={redoStack.length === 0}
                                        className={`px-2 py-1 rounded text-base ${
                                            redoStack.length === 0
                                                ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-800'
                                        }`}
                                        title={`Redo (Ctrl+Y) - ${redoStack.length} steps`}
                                    >
                                        ↷
                                    </button>
                                </div>
                                
                                {/* Add Button */}
                                <div className="relative add-menu-container">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setShowAddMenu(!showAddMenu);
                                    }}
                                        className="px-2.5 py-1 bg-indigo-500 text-white rounded text-sm hover:bg-indigo-600 flex items-center gap-1"
                                        title="Add Object"
                                >
                                        เพิ่ม
                                </button>
                                
                                {/* Add Menu Dropdown */}
                                {showAddMenu && (
                                    <div 
                                            className="absolute top-full right-0 mt-1 bg-white border rounded-lg shadow-lg z-50 min-w-[200px]"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <div className="p-2">
                                            <div className="text-xs font-semibold text-gray-600 mb-2 px-2">เลือก Band:</div>
                                            <div className="space-y-1 mb-3">
                                            <button
                                                    onClick={() => { setCurrentBand('header'); }}
                                                    className={`w-full text-left px-3 py-1.5 text-sm rounded hover:bg-blue-50 ${currentBand === 'header' ? 'bg-blue-100 font-semibold' : ''}`}
                                            >
                                                    📄 Header
                                            </button>
                                            <button
                                                    onClick={() => { setCurrentBand('detail'); }}
                                                    className={`w-full text-left px-3 py-1.5 text-sm rounded hover:bg-blue-50 ${currentBand === 'detail' ? 'bg-blue-100 font-semibold' : ''}`}
                                            >
                                                    📋 Detail
                                            </button>
                                        <button
                                                    onClick={() => { setCurrentBand('footer'); }}
                                                    className={`w-full text-left px-3 py-1.5 text-sm rounded hover:bg-blue-50 ${currentBand === 'footer' ? 'bg-blue-100 font-semibold' : ''}`}
                                        >
                                                    📄 Footer
                                        </button>
                                                <button
                                                    onClick={() => { setCurrentBand('foreground'); }}
                                                    className={`w-full text-left px-3 py-1.5 text-sm rounded hover:bg-yellow-50 ${currentBand === 'foreground' ? 'bg-yellow-100 font-semibold' : ''}`}
                                                >
                                                    ✨ Foreground
                                                </button>
                                            </div>
                                            <div className="border-t pt-2">
                                                <div className="text-xs font-semibold text-gray-600 mb-2 px-2">เลือก Object Type:</div>
                                                <div className="space-y-1">
                                                    <button
                                                        onClick={() => addObject('text', currentBand)}
                                                        className="w-full text-left px-3 py-1.5 text-sm rounded hover:bg-green-50 flex items-center gap-2"
                                                    >
                                                        <span className="w-2 h-2 rounded-full bg-green-500"></span>
                                                        Text
                                                    </button>
                                                    <button
                                                        onClick={() => addObject('line', currentBand)}
                                                        className="w-full text-left px-3 py-1.5 text-sm rounded hover:bg-blue-50 flex items-center gap-2"
                                                    >
                                                        <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                                                        Line
                                                    </button>
                                                    <button
                                                        onClick={() => addObject('compute', currentBand)}
                                                        className="w-full text-left px-3 py-1.5 text-sm rounded hover:bg-purple-50 flex items-center gap-2"
                                                    >
                                                        <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                                                        Compute
                                                    </button>
                                                    <button
                                                        onClick={() => addObject('rectangle', currentBand)}
                                                        className="w-full text-left px-3 py-1.5 text-sm rounded hover:bg-orange-50 flex items-center gap-2"
                                                    >
                                                        <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                                                        Rectangle
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                </div>
                                
                                {/* Copy/Delete Buttons - Only when object selected */}
                                {selectedId && (
                                    <>
                                        <div className="relative copy-menu-container">
                                            <button 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setShowCopyMenu(!showCopyMenu);
                                                }}
                                                className="px-2.5 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 flex items-center gap-1"
                                                title={splitMode ? 'Copy' : 'Duplicate'}
                                            >
                                                {splitMode ? 'คัดลอก' : 'ทำซ้ำ'}
                                            </button>
                                            
                                            {/* Copy/Duplicate Menu Dropdown */}
                                            {showCopyMenu && (
                                                <div 
                                                    className="absolute top-full right-0 mt-1 bg-white border rounded-lg shadow-lg z-50 min-w-[200px]"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <div className="p-2">
                                                        <div className="space-y-1">
                                                            <button
                                                                onClick={duplicateObject}
                                                                className="w-full text-left px-3 py-1.5 text-xs rounded hover:bg-blue-50 flex items-center gap-2"
                                                            >
                                                                <span>📄</span>
                                                                Duplicate (คัดลอกในฝั่งเดียวกัน)
                                                            </button>
                                                            {splitMode && (() => {
                                                                const location = findObjectLocation(selectedId);
                                                                const canCopyToRight = location?.side === 'left' && rightFrmData;
                                                                const canCopyToLeft = location?.side === 'right' && leftFrmData;
                                                                
                                                                return (
                                                                    <>
                                                                        {canCopyToRight && (
                                                                            <button
                                                                                onClick={copyToOtherSide}
                                                                                className="w-full text-left px-3 py-1.5 text-xs rounded hover:bg-green-50 flex items-center gap-2"
                                                                            >
                                                                                <span>➡️</span>
                                                                                Copy ไปฝั่งขวา
                                                                            </button>
                                                                        )}
                                                                        {canCopyToLeft && (
                                                                            <button
                                                                                onClick={copyToOtherSide}
                                                                                className="w-full text-left px-3 py-1.5 text-xs rounded hover:bg-green-50 flex items-center gap-2"
                                                                            >
                                                                                <span>⬅️</span>
                                                                                Copy ไปฝั่งซ้าย
                                                                            </button>
                                                                        )}
                                                                    </>
                                                                );
                                                            })()}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    <button 
                                        onClick={deleteObject}
                                        className="px-2.5 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600 flex items-center gap-1"
                                        title="Delete"
                                    >
                                        ลบ
                                    </button>
                                    </>
                                )}
                                
                                {/* Divider */}
                                <div className="w-px h-6 bg-gray-300 mx-1"></div>
                                
                                {/* File Group Dropdown */}
                                <details className="relative">
                                    <summary className="px-2.5 py-1 bg-gray-100 border rounded text-sm cursor-pointer hover:bg-gray-200" title="File">
                                        ไฟล์
                                    </summary>
                                    <div className="absolute left-0 mt-1 bg-white border rounded shadow-lg z-50 min-w-[200px]">
                                        <div className="p-2 space-y-1">
                                            {/* Save As Button */}
                                <button
                                                onClick={(e) => {
                                                    setShowSaveModal(true);
                                                }}
                                                className="w-full text-left px-3 py-2 text-sm rounded hover:bg-green-50 flex items-center gap-2"
                                            >
                                                <span>💾</span>
                                                <span>Save As</span>
                                </button>
                                            
                                            {/* Convert Button */}
                                            <div className="relative">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setShowConvertMenu(!showConvertMenu);
                                                    }}
                                                    className="w-full text-left px-3 py-2 text-sm rounded hover:bg-purple-50 flex items-center gap-2"
                                                >
                                                    <span>🔄</span>
                                                    <span>Convert</span>
                                                </button>
                                                
                                                {/* Convert Menu Dropdown */}
                                                {showConvertMenu && (
                                                    <div 
                                                        className="absolute right-0 top-0 mr-1 bg-white border rounded-lg shadow-lg z-50 min-w-[300px] max-w-[400px]"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <div className="p-3">
                                                            <div className="mb-3">
                                                                <label className="block text-xs font-semibold mb-1.5">เลือก Objects:</label>
                                <select 
                                                                    multiple
                                                                    size="8"
                                                                    value={selectedObjectsForConvert}
                                                                    onChange={(e) => {
                                                                        const selected = Array.from(e.target.selectedOptions, option => option.value);
                                                                        setSelectedObjectsForConvert(selected);
                                                                    }}
                                                                    className="w-full border rounded px-2 py-1 text-xs"
                                                                >
                                                                    {getAllObjects().map(obj => (
                                                                        <option key={obj.id} value={obj.id}>
                                                                            [{obj.band}] {obj.name} ({obj.type})
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                                <div className="mt-2 text-xs text-gray-500">
                                                                    กด Ctrl/Cmd เพื่อเลือกหลายตัว
                                                                </div>
                                                            </div>
                                                            
                                                            <div className="mb-3">
                                                                <label className="block text-xs font-semibold mb-1.5">Convert Band:</label>
                                                                <select
                                                                    value={selectedBandForConvert}
                                                                    onChange={(e) => setSelectedBandForConvert(e.target.value)}
                                                                    className="w-full border rounded px-2 py-1 text-xs mb-2"
                                                                >
                                                                    <option value="">-- เลือก Band --</option>
                                                                    <option value="all">All (ทุก Band)</option>
                                                                    <option value="rectangle">Rectangle (ทุก Band)</option>
                                    <option value="header">Header</option>
                                    <option value="detail">Detail</option>
                                    <option value="footer">Footer</option>
                                                                    <option value="foreground">Foreground</option>
                                </select>
                                                            </div>
                                                            
                                                            <div className="flex flex-col gap-1.5 mb-2">
                                            <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        convertSelectedObjects();
                                                                    }}
                                                                    disabled={selectedObjectsForConvert.length === 0}
                                                                    className="w-full px-2 py-1.5 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-xs"
                                            >
                                                                    Convert Objects ({selectedObjectsForConvert.length})
                                            </button>
                                            <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        convertBand();
                                                                    }}
                                                                    disabled={!selectedBandForConvert}
                                                                    className="w-full px-2 py-1.5 bg-indigo-500 text-white rounded hover:bg-indigo-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-xs"
                                            >
                                                                    Convert Band {selectedBandForConvert === 'all' ? '(All)' : 
                                                                                  selectedBandForConvert === 'rectangle' ? '(Rectangle)' :
                                                                                  `(${selectedBandForConvert ? frmData?.bands[selectedBandForConvert]?.objects?.length || 0 : 0} objects)`}
                                            </button>
                                        <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        convertBandDefinitions();
                                                                    }}
                                                                    className="w-full px-2 py-1.5 bg-purple-500 text-white rounded hover:bg-purple-600 text-xs"
                                        >
                                                                    Convert Band Definitions
                                        </button>
                                    <button 
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        convertContentSection();
                                                                    }}
                                                                    className="w-full px-2 py-1.5 bg-green-500 text-white rounded hover:bg-green-600 text-xs"
                                    >
                                                                    Convert โครงสร้าง
                                    </button>
                                                            </div>
                                                        </div>
                        </div>
                                )}
                    </div>
                                        
                                            {/* Scan Properties Button */}
                                <button
                                                onClick={async (e) => {
                                                    setShowScanModal(true);
                                                    // โหลดเงื่อนไขเดิมจากฐานข้อมูล
                                                    await loadExistingConditions();
                                                }}
                                                className="w-full text-left px-3 py-2 text-sm rounded hover:bg-orange-50 flex items-center gap-2"
                                            >
                                                <span>🔍</span>
                                                <span>สแกนคุณสมบัติ</span>
                                </button>
                                        </div>
                                    </div>
                                </details>
                                
                                {/* Divider */}
                                <div className="w-px h-6 bg-gray-300 mx-1"></div>
                                
                                {/* Pan Button */}
                                <button
                                    className={`px-2.5 py-1 rounded text-sm flex items-center gap-1 ${panMode ? 'bg-blue-500 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}
                                    onClick={() => setPanMode(!panMode)}
                                    title="Pan Mode (เลื่อนหน้าจอ)"
                                >
                                    ✋
                                </button>
                                
                                {/* Layout Dropdown */}
                                <details className="relative">
                                    <summary className="px-2.5 py-1 bg-gray-100 border rounded text-sm cursor-pointer hover:bg-gray-200 flex items-center gap-1" title="Layout Settings">
                                        เค้าโครง
                                    </summary>
                                    <div className="fixed right-4 mt-1 bg-white border rounded shadow-lg p-3 z-50 min-w-[250px]" style={{ top: '56px' }}>
                                        {/* Font Scale */}
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-sm text-gray-600">Font Scale:</span>
                                            <input
                                                type="number" 
                                                min="0.1" 
                                                step="0.1" 
                                                value={fontScale} 
                                                onChange={(e) => setFontScale(parseFloat(e.target.value))}
                                                className="w-20 text-sm border rounded px-2 py-1"
                                            />
                        </div>
                                        
                                        {/* Text Margin Top */}
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-sm text-gray-600">Text Y:</span>
                                            <input
                                                type="number" 
                                                min="0" 
                                                max="20" 
                                                value={textMarginTop} 
                                                onChange={(e) => setTextMarginTop(Number(e.target.value))}
                                                className="w-20 text-sm border rounded px-2 py-1"
                                            />
                                            <span className="text-xs text-gray-400">px</span>
                                        </div>
                                        
                                        {/* Header Height */}
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-sm text-gray-600">Header H:</span>
                                            <div className="flex items-center gap-1">
                                                <input
                                                    type="number" 
                                                    min="100" 
                                                    max="2000" 
                                                    step="100"
                                                    value={bandHeights.header} 
                                                    onChange={(e) => setBandHeights(prev => ({ ...prev, header: Number(e.target.value) }))}
                                                    className="w-20 text-sm border rounded px-2 py-1"
                                                />
                                                <span className="text-xs text-gray-400">u</span>
                                            </div>
                                        </div>
                                        
                                        {/* Detail Height */}
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-sm text-gray-600">Detail H:</span>
                                            <div className="flex items-center gap-1">
                                                <input
                                                    type="number" 
                                                    min="100" 
                                                    max="2000" 
                                                    step="100"
                                                    value={detailRowHeight} 
                                                    onChange={(e) => setDetailRowHeight(Number(e.target.value))}
                                                    className="w-20 text-sm border rounded px-2 py-1"
                                                />
                                                <span className="text-xs text-gray-400">u</span>
                                            </div>
                                        </div>
                                        
                                        {/* Footer Height */}
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-sm text-gray-600">Footer H:</span>
                                            <div className="flex items-center gap-1">
                                                <input
                                                    type="number" 
                                                    min="100" 
                                                    max="2000" 
                                                    step="100"
                                                    value={bandHeights.footer} 
                                                    onChange={(e) => setBandHeights(prev => ({ ...prev, footer: Number(e.target.value) }))}
                                                    className="w-20 text-sm border rounded px-2 py-1"
                                                />
                                                <span className="text-xs text-gray-400">u</span>
                                            </div>
                                        </div>
                                        
                                        {/* Footer Level */}
                                        <div className="flex items-center justify-between mb-2 pb-2 border-b">
                                            <span className="text-sm text-gray-600">Footer Y:</span>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={() => {
                                                        if (!frmData || !frmData.bands || !frmData.bands.footer || !frmData.bands.footer.objects) return;
                                                        setFrmData(prev => {
                                                            if (!prev || !prev.bands || !prev.bands.footer) return prev;
                                                            const newBands = { ...prev.bands };
                                                            const footerBand = { ...newBands.footer };
                                                            const updatedObjects = footerBand.objects.map(obj => {
                                                                const newObj = { ...obj };
                                                                if (obj.type === 'line') {
                                                                    newObj.y1 = Math.round((obj.y1 || 0) + 10);
                                                                    newObj.y2 = Math.round((obj.y2 || 0) + 10);
                                                                } else {
                                                                    newObj.y = Math.round((obj.y || 0) + 10);
                                                                }
                                                                return newObj;
                                                            });
                                                            footerBand.objects = updatedObjects;
                                                            newBands.footer = footerBand;
                                                            return { ...prev, bands: newBands };
                                                        });
                                                        setFooterLevel(prev => prev + 10);
                                                    }}
                                                    className="px-2 py-0.5 bg-green-500 text-white rounded hover:bg-green-600 text-sm"
                                                >
                                                    +
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        if (!frmData || !frmData.bands || !frmData.bands.footer || !frmData.bands.footer.objects) return;
                                                        setFrmData(prev => {
                                                            if (!prev || !prev.bands || !prev.bands.footer) return prev;
                                                            const newBands = { ...prev.bands };
                                                            const footerBand = { ...newBands.footer };
                                                            const updatedObjects = footerBand.objects.map(obj => {
                                                                const newObj = { ...obj };
                                                                if (obj.type === 'line') {
                                                                    newObj.y1 = Math.round((obj.y1 || 0) - 10);
                                                                    newObj.y2 = Math.round((obj.y2 || 0) - 10);
                                                                } else {
                                                                    newObj.y = Math.round((obj.y || 0) - 10);
                                                                }
                                                                return newObj;
                                                            });
                                                            footerBand.objects = updatedObjects;
                                                            newBands.footer = footerBand;
                                                            return { ...prev, bands: newBands };
                                                        });
                                                        setFooterLevel(prev => prev - 10);
                                                    }}
                                                    className="px-2 py-0.5 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
                                                >
                                                    -
                                                </button>
                                                <span className="text-xs text-gray-400">({footerLevel})</span>
                                            </div>
                                        </div>
                                    </div>
                                </details>
                                
                                {/* View Dropdown */}
                                <details className="relative">
                                    <summary className="px-2.5 py-1 bg-gray-100 border rounded text-sm cursor-pointer hover:bg-gray-200 flex items-center gap-1" title="View Settings">
                                        มุมมอง
                                    </summary>
                                    <div className="fixed right-4 mt-1 bg-white border rounded shadow-lg p-3 z-50 min-w-[350px]" style={{ top: '56px' }}>
                                        {/* Zoom Level */}
                                        <div className="flex items-center justify-between mb-2 pb-2 border-b">
                                            <span className="text-sm text-gray-600">Zoom:</span>
                                            <div className="flex items-center gap-1">
                                                <input
                                                    type="number"
                                                    min="80"
                                                    max="200"
                                                    value={zoomLevel}
                                                    onChange={(e) => {
                                                        const value = Number(e.target.value);
                                                        setZoomLevel(Math.max(80, Math.min(200, value)));
                                                    }}
                                                    className="w-16 text-sm border rounded px-2 py-1"
                                                />
                                                <span className="text-xs text-gray-400">%</span>
                                            </div>
                                        </div>
                                        
                                        {/* Detail Rows */}
                                        <div className="flex items-center justify-between mb-2 pb-2 border-b">
                                            <span className="text-sm text-gray-600">Detail Rows:</span>
                                            <input
                                                type="number" 
                                                min="0" 
                                                max="50" 
                                                value={detailRows} 
                                                onChange={(e) => setDetailRows(Number(e.target.value))}
                                                className="w-16 text-sm border rounded px-2 py-1"
                                            />
                                        </div>
                                        
                                        {/* Objects & Layout Visibility */}
                                        <div className="mb-2 pb-2 border-b">
                                            <div className="text-sm text-gray-600 font-semibold mb-2">แสดง Objects & Layout:</div>
                                            <div className="flex gap-2 mb-2">
                                                <select
                                                    value={visibilitySelectedBand}
                                                    onChange={(e) => setVisibilitySelectedBand(e.target.value)}
                                                    className="flex-1 border rounded px-2 py-1 text-xs"
                                                >
                                                    <option value="header">Header</option>
                                                    <option value="detail">Detail</option>
                                                    <option value="footer">Footer</option>
                                                    <option value="foreground">Foreground</option>
                                                </select>
                                                <select
                                                    value={visibilitySelectedObjectType}
                                                    onChange={(e) => setVisibilitySelectedObjectType(e.target.value)}
                                                    className="flex-1 border rounded px-2 py-1 text-xs"
                                                >
                                                    <option value="text">Text</option>
                                                    <option value="line">Line</option>
                                                    <option value="compute">Compute</option>
                                                    <option value="rectangle">Rectangle</option>
                                                </select>
                                            </div>
                                            <div className="flex gap-4">
                                                <label className="flex items-center gap-1 text-xs cursor-pointer">
                                                    <input 
                                                        type="checkbox" 
                                                        checked={bandVisibility[visibilitySelectedBand]?.[visibilitySelectedObjectType] || false}
                                                        onChange={(e) => {
                                                            setBandVisibility(prev => ({
                                                                ...prev,
                                                                [visibilitySelectedBand]: {
                                                                    ...(prev[visibilitySelectedBand] || {}),
                                                                    [visibilitySelectedObjectType]: e.target.checked
                                                                }
                                                            }));
                                                        }}
                                                        className="rounded"
                                                    />
                                                    <span>Objects</span>
                                                </label>
                                                <label className="flex items-center gap-1 text-xs cursor-pointer">
                                                    <input 
                                                        type="checkbox" 
                                                        checked={layoutVisibility[visibilitySelectedBand]?.[visibilitySelectedObjectType] || false}
                                                        onChange={(e) => {
                                                            setLayoutVisibility(prev => ({
                                                                ...prev,
                                                                [visibilitySelectedBand]: {
                                                                    ...(prev[visibilitySelectedBand] || {}),
                                                                    [visibilitySelectedObjectType]: e.target.checked
                                                                }
                                                            }));
                                                        }}
                                                        className="rounded"
                                                    />
                                                    <span>Layout</span>
                                                </label>
                                            </div>
                                        </div>
                                        
                                        {/* Split View */}
                                        <div className="mb-2 pb-2 border-b">
                                            <div className="text-sm text-gray-600 font-semibold mb-2">Split View:</div>
                                            {!splitMode ? (
                                                <label className="cursor-pointer inline-block">
                                                    <input 
                                                        type="file" 
                                                        accept=".frm" 
                                                        onChange={(e) => {
                                                            const file = e.target.files[0];
                                                            if (file) {
                                                                if (frmData) {
                                                                    setLeftFrmData(frmData);
                                                                    setLeftFileName(originalFileName);
                                                                }
                                                                setSplitMode(true);
                                                                handleSplitFileDrop(file, frmData ? 'right' : 'left');
                                                            }
                                                        }}
                                                        className="hidden"
                                                    />
                                                    <span className="px-2 py-1 bg-gray-200 text-gray-700 hover:bg-gray-300 cursor-pointer rounded text-xs">
                                                        📊 เปิด Split View
                                                    </span>
                                                </label>
                                            ) : (
                                                <button
                                                    onClick={() => {
                                                        setSplitMode(false);
                                                        setLeftFrmData(null);
                                                        setRightFrmData(null);
                                                        setLeftFileName('');
                                                        setRightFileName('');
                                                    }}
                                                    className="px-2 py-1 bg-blue-600 text-white hover:bg-blue-700 rounded text-xs"
                                                >
                                                    ❌ ปิด Split View
                                                </button>
                                            )}
                                        </div>
                                        
                                        {/* Form Type */}
                                        <div className="mb-2 pb-2 border-b">
                                            <div className="text-sm text-gray-600 font-semibold mb-2">ประเภทฟอร์ม:</div>
                                            <div className="flex gap-2 flex-wrap">
                                                {Object.entries(FORM_TYPES).map(([key, value]) => (
                                                    <label key={key} className="flex items-center gap-1 text-xs cursor-pointer">
                                                        <input 
                                                            type="radio" 
                                                            name="formType"
                                                            value={key}
                                                            checked={formType === key}
                                                            onChange={(e) => setFormType(e.target.value)}
                                                            className="rounded"
                                                        />
                                                        <span>{value.name}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                        
                                        {/* Helper Options */}
                                        <div>
                                            <label className="flex items-center gap-1 text-xs">
                                                <input 
                                                    type="checkbox" 
                                                    checked={showCenterPoint}
                                                    onChange={(e) => setShowCenterPoint(e.target.checked)}
                                                    className="rounded"
                                                />
                                                <span className="text-red-600">🎯 Show Center Point</span>
                                            </label>
                                        </div>
                                    </div>
                                </details>
                            </>
                        )}
                    </div>
                    </div>
                    
                    {/* Converted Code Display Modal */}
                    {(convertedObjectsCode || convertedBandCode || convertedContentCode) && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => {
                            setConvertedObjectsCode('');
                            setConvertedBandCode('');
                            setConvertedContentCode('');
                        }}>
                            <div 
                                className={`bg-white rounded-lg shadow-xl p-6 max-h-[90vh] overflow-y-auto transition-all ${
                                    editingObject 
                                        ? 'w-[calc(90vw-320px)] max-w-3xl mr-[320px]' 
                                        : 'w-[90vw] max-w-4xl'
                                }`}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-lg font-bold">
                                        {convertedObjectsCode ? 'Converted Objects FRM Code' : 
                                         convertedBandCode ? (selectedBandForConvert === 'rectangle' ? 'Converted Rectangle FRM Code' : 
                                                              convertedBandCode.includes('Band Definitions') ? 'Converted Band Definitions FRM Code' :
                                                              'Converted Band FRM Code') :
                                         'Converted โครงสร้าง FRM Code'}
                                    </h2>
                                    <div className="flex items-center gap-3">
                                        {showCopySuccess && (
                                            <span className="text-base text-green-600 font-semibold animate-fade-out px-3 py-1 bg-green-50 rounded-md border border-green-200">
                                                ✓ คัดลอกแล้ว
                                            </span>
                                        )}
                                        <button
                                            onClick={() => {
                                                setConvertedObjectsCode('');
                                                setConvertedBandCode('');
                                                setConvertedContentCode('');
                                                setShowCopySuccess(false);
                                            }} 
                                            className="text-gray-500 hover:text-gray-700 text-2xl"
                                        >
                                            &times;
                                        </button>
                                    </div>
                                </div>
                                
                                <textarea
                                    value={convertedObjectsCode || convertedBandCode || convertedContentCode}
                                    readOnly
                                    className="w-full border rounded px-3 py-2 font-mono text-xs"
                                    rows="25"
                                    onClick={(e) => e.target.select()}
                                />
                                
                                <div className="mt-4 flex gap-2">
                                    <button
                                        onClick={() => {
                                            navigator.clipboard.writeText(convertedObjectsCode || convertedBandCode || convertedContentCode);
                                            
                                            // Animation bounce
                                            setCopyButtonBounce(true);
                                            setTimeout(() => setCopyButtonBounce(false), 400);
                                            
                                            // แสดง label แจ้งเตือน
                                            setShowCopySuccess(true);
                                            setTimeout(() => {
                                                setShowCopySuccess(false);
                                            }, 1000);
                                        }}
                                        className={`px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-all ${copyButtonBounce ? 'animate-smooth-bounce' : ''}`}
                                    >
                                        📋 คัดลอก
                                    </button>
                                    <button
                                        onClick={() => {
                                            setConvertedObjectsCode('');
                                            setConvertedBandCode('');
                                            setConvertedContentCode('');
                                            setShowCopySuccess(false);
                                        }}
                                        className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
                                    >
                                        ปิด
                                    </button>
                                </div>
                            </div>
                        </div>
                        )}
                    
                    {/* Scan Properties Modal */}
                    {showScanModal && (
                        <div 
                            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" 
                            onClick={() => {
                                setShowScanModal(false);
                                setScanResult(null);
                                setExpandedConditions(new Set()); // Reset expanded items
                            }}
                        >
                            <div 
                                className="bg-white rounded-lg shadow-xl p-6 w-[90vw] max-w-5xl max-h-[90vh] overflow-y-auto" 
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-xl font-bold">🔍 สแกนคุณสมบัติ (Conditional Attributes)</h2>
                                    <button 
                                        onClick={() => {
                                            setShowScanModal(false);
                                            setScanResult(null);
                                            setExpandedConditions(new Set()); // Reset expanded items
                                        }} 
                                        className="text-gray-500 hover:text-gray-700 text-2xl"
                                    >
                                        &times;
                                    </button>
                    </div>

                                {/* Existing Conditions Section */}
                                <div className="mb-6">
                                    <h3 className="text-lg font-semibold mb-3">📋 เงื่อนไขที่เคยสแกนไว้ (จากฐานข้อมูล)</h3>
                                    <div className="border rounded-lg p-4 bg-gray-50 max-h-60 overflow-y-auto">
                                        {Object.keys(existingConditions).map(bandName => {
                                            const conditions = existingConditions[bandName] || [];
                                            if (conditions.length === 0) return null;
                                            
                                            return (
                                                <div key={bandName} className="mb-4">
                                                    <div className="font-semibold text-blue-600 mb-2">
                                                        📌 {bandName.toUpperCase()} BAND ({conditions.length} รายการ)
                                                    </div>
                                                    <div className="pl-4 space-y-2">
                                                        {conditions.map((cond, idx) => {
                                                            // สร้าง unique key สำหรับแต่ละ condition
                                                            const conditionKey = `${bandName}_${cond.condition_type || cond.attribute_name}_${idx}`;
                                                            const isExpanded = expandedConditions.has(conditionKey);
                                                            
                                                            return (
                                                                <div key={idx} className="border border-gray-200 rounded-lg bg-white hover:shadow-md transition-shadow">
                                                                    {/* Header - คลิกเพื่อ expand/collapse */}
                                                                    <button
                                                                        onClick={() => {
                                                                            const newExpanded = new Set(expandedConditions);
                                                                            if (isExpanded) {
                                                                                newExpanded.delete(conditionKey);
                                                                            } else {
                                                                                newExpanded.add(conditionKey);
                                                                            }
                                                                            setExpandedConditions(newExpanded);
                                                                        }}
                                                                        className="w-full text-left p-2 flex items-center justify-between hover:bg-gray-50 rounded-t-lg"
                                                                    >
                                                                        <div className="flex-1 min-w-0">
                                                                            {cond.description ? (
                                                                                <>
                                                                                    <div className="font-semibold text-blue-700 truncate">{cond.description}</div>
                                                                                    <div className="text-xs text-gray-500 mt-0.5 flex items-center gap-2">
                                                                                        <span className="font-mono bg-gray-100 px-1 rounded">[{cond.condition_type || cond.attribute_name}]</span>
                                                                                        {cond.usage_count && (
                                                                                            <span className="text-gray-600">({cond.usage_count} ครั้ง)</span>
                                                                                        )}
                                                                                    </div>
                                                                                </>
                                                                            ) : (
                                                                                <>
                                                                                    <div className="font-semibold text-gray-700">
                                                                                        <span className="font-mono">{cond.object_name || cond.condition_type}</span>
                                                                                        <span className="text-gray-600 ml-2">: {cond.attribute_name}</span>
                                                                                    </div>
                                                                                    {cond.condition_type && (
                                                                                        <span className="text-gray-500 text-xs font-mono bg-gray-100 px-1 rounded mt-0.5 inline-block">[{cond.condition_type}]</span>
                                                                                    )}
                                                                                </>
                                                                            )}
                                                                        </div>
                                                                        <div className="ml-2 flex-shrink-0">
                                                                            <svg
                                                                                className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'transform rotate-180' : ''}`}
                                                                                fill="none"
                                                                                stroke="currentColor"
                                                                                viewBox="0 0 24 24"
                                                                            >
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                                            </svg>
                                                                        </div>
                                                                    </button>
                                                                    
                                                                    {/* Details - แสดงเมื่อ expand */}
                                                                    {isExpanded && (
                                                                        <div className="px-2 pb-2 pt-1 border-t border-gray-100 bg-gray-50 rounded-b-lg">
                                                                            <div className="space-y-2 text-xs">
                                                                                {/* Attribute Name */}
                                                                                <div>
                                                                                    <span className="font-semibold text-gray-600">Attribute:</span>
                                                                                    <span className="ml-2 font-mono text-gray-800">{cond.attribute_name}</span>
                                                                                </div>
                                                                                
                                                                                {/* Condition Type */}
                                                                                {cond.condition_type && (
                                                                                    <div>
                                                                                        <span className="font-semibold text-gray-600">Type:</span>
                                                                                        <span className="ml-2 font-mono text-purple-700 bg-purple-50 px-1 rounded">{cond.condition_type}</span>
                                                                                    </div>
                                                                                )}
                                                                                
                                                                                {/* Band Name */}
                                                                                <div>
                                                                                    <span className="font-semibold text-gray-600">Band:</span>
                                                                                    <span className="ml-2 text-blue-600 font-semibold">{cond.band_name}</span>
                                                                                </div>
                                                                                
                                                                                {/* Condition Expression */}
                                                                                {cond.condition_expression && (
                                                                                    <div>
                                                                                        <span className="font-semibold text-gray-600">Expression:</span>
                                                                                        <div className="mt-1 p-2 bg-gray-100 rounded border border-gray-200 font-mono text-xs text-gray-800 break-all max-h-32 overflow-y-auto">
                                                                                            {cond.condition_expression}
                                                                                        </div>
                                                                                    </div>
                                                                                )}
                                                                                
                                                                                {/* Description */}
                                                                                {cond.description && (
                                                                                    <div>
                                                                                        <span className="font-semibold text-gray-600">Description:</span>
                                                                                        <div className="mt-1 text-gray-700">{cond.description}</div>
                                                                                    </div>
                                                                                )}
                                                                                
                                                                                {/* Usage Count */}
                                                                                {cond.usage_count && (
                                                                                    <div>
                                                                                        <span className="font-semibold text-gray-600">Usage Count:</span>
                                                                                        <span className="ml-2 text-green-600 font-semibold">{cond.usage_count} ครั้ง</span>
                                                                                    </div>
                                                                                )}
                                                                                
                                                                                {/* File Names */}
                                                                                {cond.file_names && (
                                                                                    <div>
                                                                                        <span className="font-semibold text-gray-600">ไฟล์ที่ใช้:</span>
                                                                                        <div className="mt-1 p-2 bg-gray-100 rounded border border-gray-200 text-gray-700 break-all max-h-24 overflow-y-auto">
                                                                                            {cond.file_names.split(', ').map((fileName, fileIdx) => (
                                                                                                <div key={fileIdx} className="text-xs py-0.5">• {fileName}</div>
                                                                                            ))}
                                                                                        </div>
                                                                                    </div>
                                                                                )}
                                                                                
                                                                                {/* Object Name (ถ้ามี) */}
                                                                                {cond.object_name && cond.object_name !== cond.condition_type && (
                                                                                    <div>
                                                                                        <span className="font-semibold text-gray-600">Object:</span>
                                                                                        <span className="ml-2 font-mono text-gray-800">{cond.object_name}</span>
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        {Object.values(existingConditions).flat().length === 0 && (
                                            <div className="text-gray-500 text-center py-4">ยังไม่มีเงื่อนไขที่เคยสแกนไว้</div>
                                        )}
                                    </div>
                                </div>

                                {/* Scan Button */}
                                <div className="mb-6">
                                    <button
                                        onClick={scanConditions}
                                        disabled={isScanning || !frmData}
                                        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
                                    >
                                        {isScanning ? '⏳ กำลังสแกน...' : '🔍 สแกน .frm ปัจจุบัน'}
                                    </button>
                                </div>

                                {/* Scan Results */}
                                {scanResult && (
                                    <div className="mb-6">
                                        <h3 className="text-lg font-semibold mb-3">📊 ผลการสแกน</h3>
                                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                                            <div className="grid grid-cols-3 gap-4 text-center">
                                                <div>
                                                    <div className="text-2xl font-bold text-green-600">{scanResult.summary?.new || 0}</div>
                                                    <div className="text-sm text-gray-600">เงื่อนไขใหม่</div>
                                                </div>
                                                <div>
                                                    <div className="text-2xl font-bold text-yellow-600">{scanResult.summary?.duplicate || 0}</div>
                                                    <div className="text-sm text-gray-600">ซ้ำกับฐานข้อมูล</div>
                                                </div>
                                                <div>
                                                    <div className="text-2xl font-bold text-orange-600">{scanResult.summary?.updated || 0}</div>
                                                    <div className="text-sm text-gray-600">อัปเดต</div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Details by Band */}
                                        <div className="border rounded-lg p-4 bg-gray-50 max-h-96 overflow-y-auto">
                                            {['header', 'detail', 'footer', 'foreground'].map(bandName => {
                                                const newItems = (scanResult.details?.new || []).filter(item => item.band_name === bandName);
                                                const duplicateItems = (scanResult.details?.duplicate || []).filter(item => item.band_name === bandName);
                                                const updatedItems = (scanResult.details?.updated || []).filter(item => item.new?.band_name === bandName);
                                                
                                                const totalItems = newItems.length + duplicateItems.length + updatedItems.length;
                                                if (totalItems === 0) return null;

                                                return (
                                                    <div key={bandName} className="mb-4">
                                                        <div className="font-semibold text-blue-600 mb-2">
                                                            📌 {bandName.toUpperCase()} BAND
                                                        </div>
                                                        <div className="pl-4 space-y-2">
                                                            {/* New Items */}
                                                            {newItems.map((item, idx) => (
                                                                <div key={idx} className="text-sm">
                                                                    <span className="text-green-600 font-semibold">🆕</span>{' '}
                                                                    <span className="font-mono">{item.object_name}</span>: <span className="text-gray-600">{item.attribute_name}</span>
                                                                    <div className="text-xs text-gray-500 ml-6 mt-1">
                                                                        <span className="bg-green-100 px-2 py-0.5 rounded">ใหม่</span> ยังไม่มีในฐานข้อมูล
                                                                    </div>
                                                                </div>
                                                            ))}
                                                            
                                                            {/* Duplicate Items */}
                                                            {duplicateItems.map((item, idx) => (
                                                                <div key={idx} className="text-sm">
                                                                    <span className="text-yellow-600 font-semibold">✅</span>{' '}
                                                                    <span className="font-mono">{item.object_name}</span>: <span className="text-gray-600">{item.attribute_name}</span>
                                                                    <div className="text-xs text-gray-500 ml-6 mt-1">
                                                                        <span className="bg-yellow-100 px-2 py-0.5 rounded">ซ้ำ</span> มีในฐานข้อมูลแล้ว
                                                                    </div>
                                                                </div>
                                                            ))}
                                                            
                                                            {/* Updated Items */}
                                                            {updatedItems.map((item, idx) => (
                                                                <div key={idx} className="text-sm">
                                                                    <span className="text-orange-600 font-semibold">🔄</span>{' '}
                                                                    <span className="font-mono">{item.new?.object_name}</span>: <span className="text-gray-600">{item.new?.attribute_name}</span>
                                                                    <div className="text-xs text-gray-500 ml-6 mt-1">
                                                                        <span className="bg-orange-100 px-2 py-0.5 rounded">อัปเดต</span> มีการเปลี่ยนแปลง
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* Save Options */}
                                        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                                            <h4 className="font-semibold mb-3">⚙️ ตัวเลือกการบันทึก:</h4>
                                            <div className="space-y-2">
                                                <label className="flex items-center">
                                                    <input
                                                        type="radio"
                                                        name="saveOption"
                                                        value="new_only"
                                                        checked={saveOption === 'new_only'}
                                                        onChange={(e) => setSaveOption(e.target.value)}
                                                        className="mr-2"
                                                    />
                                                    เพิ่มเฉพาะเงื่อนไขใหม่
                                                </label>
                                                <label className="flex items-center">
                                                    <input
                                                        type="radio"
                                                        name="saveOption"
                                                        value="all"
                                                        checked={saveOption === 'all'}
                                                        onChange={(e) => setSaveOption(e.target.value)}
                                                        className="mr-2"
                                                    />
                                                    เพิ่มทั้งหมด (รวมที่ซ้ำ)
                                                </label>
                                                <label className="flex items-center">
                                                    <input
                                                        type="radio"
                                                        name="saveOption"
                                                        value="overwrite"
                                                        checked={saveOption === 'overwrite'}
                                                        onChange={(e) => setSaveOption(e.target.value)}
                                                        className="mr-2"
                                                    />
                                                    เพิ่มทับเงื่อนไขที่ซ้ำ
                                                </label>
                                            </div>
                                        </div>

                                        {/* Save Button */}
                                        <div className="mt-4 flex gap-2">
                                            <button
                                                onClick={saveScannedConditions}
                                                className="flex-1 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                                            >
                                                ✅ บันทึก
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setShowScanModal(false);
                                                    setScanResult(null);
                                                    setExpandedConditions(new Set()); // Reset expanded items
                                                }}
                                                className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
                                            >
                                                ❌ ยกเลิก
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                {/* Main Workspace */}
                {splitMode ? (
                    /* Split View */
                    <div 
                        className="flex-1 flex relative overflow-hidden"
                        style={{ 
                            marginLeft: editingObject ? '320px' : '0',
                            transition: 'margin-left 0.2s ease'
                        }}
                    >
                        {/* Left Pane */}
                        <div 
                            className="relative border-r border-gray-300"
                            style={{ width: `${splitDividerPosition}%` }}
                        >
                            <EditorPane
                                frmData={leftFrmData}
                                fileName={leftFileName}
                                isLoading={leftIsLoading}
                                side="left"
                                onFileDrop={(file) => handleSplitFileDrop(file, 'left')}
                                onCopyToOtherSide={(objectId) => copyObjectToOtherSide('left', 'right', objectId)}
                                otherSideData={rightFrmData}
                                layout={layout}
                                zoomLevel={zoomLevel}
                                fontScale={fontScale}
                                textMarginTop={textMarginTop}
                                detailRowHeight={detailRowHeight}
                                detailRows={detailRows}
                                bandVisibility={bandVisibility}
                                layoutVisibility={layoutVisibility}
                                showCenterPoint={showCenterPoint}
                                panMode={panMode}
                                selectedId={selectedId}
                                setSelectedId={setSelectedId}
                                dragState={dragState}
                                setDragState={setDragState}
                                panState={panState}
                                setPanState={setPanState}
                                editingObject={editingObject}
                                setEditingObject={setEditingObject}
                                resizeState={resizeState}
                                setResizeState={setResizeState}
                                bandHeights={bandHeights}
                                setBandHeights={setBandHeights}
                                currentBand={currentBand}
                                setCurrentBand={setCurrentBand}
                                renderObject={renderObject}
                                renderResizeHandles={renderResizeHandles}
                            />
                        </div>
                        
                        {/* Resizable Divider */}
                        <div
                            className="w-1 bg-gray-400 hover:bg-blue-500 cursor-col-resize relative z-10"
                            onMouseDown={(e) => {
                                e.preventDefault();
                                setSplitDividerDragging(true);
                            }}
                        >
                            <div className="absolute inset-y-0 -left-2 -right-2"></div>
                        </div>
                        
                        {/* Right Pane */}
                        <div 
                            className="relative"
                            style={{ width: `${100 - splitDividerPosition}%` }}
                        >
                            <EditorPane
                                frmData={rightFrmData}
                                fileName={rightFileName}
                                isLoading={rightIsLoading}
                                side="right"
                                onFileDrop={(file) => handleSplitFileDrop(file, 'right')}
                                onCopyToOtherSide={(objectId) => copyObjectToOtherSide('right', 'left', objectId)}
                                otherSideData={leftFrmData}
                                layout={layout}
                                zoomLevel={zoomLevel}
                                fontScale={fontScale}
                                textMarginTop={textMarginTop}
                                detailRowHeight={detailRowHeight}
                                detailRows={detailRows}
                                bandVisibility={bandVisibility}
                                layoutVisibility={layoutVisibility}
                                showCenterPoint={showCenterPoint}
                                panMode={panMode}
                                formType={formType}
                                selectedId={selectedId}
                                setSelectedId={setSelectedId}
                                dragState={dragState}
                                setDragState={setDragState}
                                panState={panState}
                                setPanState={setPanState}
                                editingObject={editingObject}
                                setEditingObject={setEditingObject}
                                resizeState={resizeState}
                                setResizeState={setResizeState}
                                bandHeights={bandHeights}
                                setBandHeights={setBandHeights}
                                currentBand={currentBand}
                                setCurrentBand={setCurrentBand}
                                renderObject={renderObject}
                                renderResizeHandles={renderResizeHandles}
                            />
                        </div>
                    </div>
                ) : (
                    /* Single View */
                <div 
                    ref={containerRef}
                    className="flex-1 overflow-auto relative cursor-default"
                    style={{ cursor: panMode ? 'grab' : 'default' }}
                    onMouseDown={(e) => {
                        if (panMode) {
                            setPanState({ startX: e.clientX, startY: e.clientY, scrollLeft: containerRef.current.scrollLeft, scrollTop: containerRef.current.scrollTop });
                        }
                    }}
                >
                    {/* Skeleton Loading State */}
                    {isLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                            <div className="text-center space-y-4">
                                <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto"></div>
                                <div className="space-y-2">
                                    <div className="h-4 bg-gray-300 rounded w-48 mx-auto animate-pulse"></div>
                                    <div className="h-3 bg-gray-200 rounded w-32 mx-auto animate-pulse"></div>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {/* Empty State */}
                    {!frmData && !isLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
                            <div className="text-center space-y-4">
                                <div className="text-gray-400 text-6xl">📄</div>
                                <div className="space-y-2">
                                    <h2 className="text-xl font-semibold text-gray-600">FRM Editor</h2>
                                    <p className="text-gray-500">กรุณาเลือกไฟล์ .FRM เพื่อเริ่มต้น</p>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {frmData && (
                    <svg
                        ref={svgRef}
                        width={layout.canvasWidthPx}
                        height={layout.canvasHeightPx}
                        style={{ 
                            transform: `scale(${zoomLevel / 100})`, 
                            transformOrigin: 'top left',
                            backgroundColor: '#e5e7eb' // Gray background for workspace
                        }}
                        onClick={() => setSelectedId(null)}
                    >
                        {/* 1. Form Paper Background */}
                        <rect
                            x={layout.formLeft}
                            y={layout.formTop}
                            width={layout.formWidthPx}
                            height={layout.formHeightPx}
                            fill="white"
                            filter="drop-shadow(0 4px 6px rgba(0,0,0,0.1))"
                        />
                        
                        {/* Form Boundary Highlight (when divider exceeds boundary) */}
                        {formType && FORM_TYPES[formType]?.width && FORM_TYPES[formType]?.height && (
                            <rect
                                x={layout.formLeft}
                                y={layout.formTop}
                                width={layout.formWidthPx}
                                height={layout.formHeightPx}
                                fill="none"
                                stroke="#ef4444"
                                strokeWidth="2"
                                strokeDasharray="5,5"
                                opacity={dividerDrag === 'footer' && dividerExceedsBoundary ? 0.8 : 0}
                                className="transition-opacity duration-200"
                            />
                        )}
                        
                        {/* 1.5 Center Point (จุดกึ่งกลาง Form) */}
                        {showCenterPoint && (
                            <g>
                                {/* Center Crosshair */}
                                <circle
                                    cx={layout.formLeft + layout.formWidthPx / 2}
                                    cy={layout.formTop + layout.formHeightPx / 2}
                                    r="8"
                                    fill="red"
                                    opacity="0.7"
                                />
                                <line
                                    x1={layout.formLeft + layout.formWidthPx / 2 - 15}
                                    y1={layout.formTop + layout.formHeightPx / 2}
                                    x2={layout.formLeft + layout.formWidthPx / 2 + 15}
                                    y2={layout.formTop + layout.formHeightPx / 2}
                                    stroke="red"
                                    strokeWidth="2"
                                    opacity="0.7"
                                />
                                <line
                                    x1={layout.formLeft + layout.formWidthPx / 2}
                                    y1={layout.formTop + layout.formHeightPx / 2 - 15}
                                    x2={layout.formLeft + layout.formWidthPx / 2}
                                    y2={layout.formTop + layout.formHeightPx / 2 + 15}
                                    stroke="red"
                                    strokeWidth="2"
                                    opacity="0.7"
                                />
                                <text
                                    x={layout.formLeft + layout.formWidthPx / 2 + 20}
                                    y={layout.formTop + layout.formHeightPx / 2 - 10}
                                    fontSize="12"
                                    fill="red"
                                    fontWeight="bold"
                                >
                                    CENTER
                                </text>
                            </g>
                        )}
                        
                        {/* 2. Band Background Layouts */}
                        <>
                            {/* Header Band Background (Green) - Always visible */}
                                <rect
                                    x={layout.formLeft}
                                    y={bandOffsets.header.top}
                                    width={layout.formWidthPx}
                                    height={bandOffsets.detail.top - bandOffsets.header.top}
                                    fill="rgba(34, 197, 94, 0.1)" // Green with opacity
                                    stroke="rgba(34, 197, 94, 0.3)"
                                    strokeWidth="1"
                                />
                                
                                {/* Detail Band Background (Red) - Always visible */}
                                {(() => {
                                    // คำนวณ detail band height จาก totalDetailRowsHeight
                                    const totalDetailRowsHeight = (detailRowHeight * BASE_SCALE) * detailRows;
                                    const formTypeConfig = FORM_TYPES[formType] || null;
                                    
                                    let detailBandHeight;
                                    if (formType && formTypeConfig && formTypeConfig.width && formTypeConfig.height) {
                                        // สำหรับฟอร์มที่มีประเภท: ใช้ totalDetailRowsHeight แต่จำกัดไม่ให้เกินพื้นที่ที่มี
                                        const availableHeight = Math.max(0, bandOffsets.footer.top - bandOffsets.detail.top);
                                        // ใช้ totalDetailRowsHeight แต่ไม่ให้เกิน availableHeight
                                        detailBandHeight = Math.min(totalDetailRowsHeight, availableHeight);
                                    } else {
                                        // ปกติ: ใช้ totalDetailRowsHeight
                                        detailBandHeight = totalDetailRowsHeight;
                                    }
                                    
                                    return (
                                <rect
                                            x={layout.formLeft}
                                            y={bandOffsets.detail.top}
                                            width={layout.formWidthPx}
                                            height={Math.max(0, detailBandHeight)}
                                    fill="rgba(239, 68, 68, 0.1)" // Red with opacity
                                    stroke="rgba(239, 68, 68, 0.3)"
                                    strokeWidth="1"
                                />
                                    );
                                })()}
                                
                                {/* Footer Band Background (Blue) - Always visible */}
                                <rect
                                    x={layout.formLeft}
                                    y={bandOffsets.footer.top}
                                    width={layout.formWidthPx}
                                    height={Math.min(bandHeights.footer * BASE_SCALE, layout.formHeightPx - (bandOffsets.footer.top - layout.formTop))}
                                    fill="rgba(59, 130, 246, 0.1)" // Blue with opacity
                                    stroke="rgba(59, 130, 246, 0.3)"
                                    strokeWidth="1"
                                />

                        </>

                        {/* 3. Render Objects */}
                        <>
                                {/* Header Objects */}
                                {frmData.bands.header?.objects
                                    ?.filter(obj => bandVisibility.header?.[obj.type] !== false)
                                    .map((obj, i) => {
                                        const uniqueId = getObjectId(obj, 'header', 0);
                                        return renderObject(obj, 'header', 0, uniqueId, bandOffsets.header, bandVisibility.header, layoutVisibility.header, selectedId, setSelectedId, editingObject, setEditingObject, dragState, resizeState, fontScale, textMarginTop, detailRowHeight, null, svgRef, panMode, bandOffsets, layoutVisibility, frmData);
                                    })}
                                
                                {/* Detail Objects (Repeated Rows) */}
                                {Array.from({ length: detailRows }).map((_, rIndex) => (
                                    <g key={`row_${rIndex}`}>
                                        {frmData.bands.detail?.objects
                                            ?.filter(obj => bandVisibility.detail?.[obj.type] !== false)
                                            .map((obj, i) => {
                                                const uniqueId = getObjectId(obj, 'detail', rIndex);
                                                return renderObject(obj, 'detail', rIndex, uniqueId, bandOffsets.detail, bandVisibility.detail, layoutVisibility.detail, selectedId, setSelectedId, editingObject, setEditingObject, dragState, resizeState, fontScale, textMarginTop, detailRowHeight, null, svgRef, panMode, bandOffsets, layoutVisibility, frmData);
                                            })}
                                        {/* Foreground Objects (Overlay on ALL bands - rendered once, not per row) */}
                                        {rIndex === 0 && frmData.bands.foreground?.objects
                                            ?.filter(obj => bandVisibility.foreground?.[obj.type] !== false)
                                            .map((obj, i) => {
                                                const uniqueId = getObjectId(obj, 'foreground', 0);
                                                // Use foreground band offsets (starts from A4 top + margin, overlays all bands)
                                                return renderObject(obj, 'foreground', 0, uniqueId, bandOffsets.foreground, bandVisibility.foreground, layoutVisibility.foreground, selectedId, setSelectedId, editingObject, setEditingObject, dragState, resizeState, fontScale, textMarginTop, detailRowHeight, null, svgRef, panMode, bandOffsets, layoutVisibility, frmData);
                                            })}
                                    </g>
                                ))}
                                
                                {/* Footer Objects */}
                                {frmData.bands.footer?.objects
                                    ?.filter(obj => bandVisibility.footer?.[obj.type] !== false)
                                    .map((obj, i) => {
                                        const uniqueId = getObjectId(obj, 'footer', 0);
                                        return renderObject(obj, 'footer', 0, uniqueId, bandOffsets.footer, bandVisibility.footer, layoutVisibility.footer, selectedId, setSelectedId, editingObject, setEditingObject, dragState, resizeState, fontScale, textMarginTop, detailRowHeight, null, svgRef, panMode, bandOffsets, layoutVisibility, frmData);
                                    })}
                        </>
                    </svg>
                    )}

                    {/* Properties Panel - Sidebar on Left */}
                {editingObject && (
                        <div 
                            className="fixed left-0 bottom-0 z-50 bg-white shadow-2xl border-r-2 border-gray-300 w-80 overflow-y-auto"
                            style={{ top: '60px' }}
                        >
                        <div className="flex justify-between items-center p-2 border-b bg-gray-50">
                            <h2 className="text-xs font-bold">Edit {editingObject.obj.type.toUpperCase()}</h2>
                            <button 
                                onClick={() => {
                                    setEditingObject(null);
                                    setObjectFrmCode('');
                                    setOriginalLineValues(null);
                                    previousLineValuesRef.current = null;
                                    lineOrientationRef.current = null;
                                }} 
                                className="text-gray-500 hover:text-gray-700 text-xl font-bold leading-none"
                                title="ปิด"
                            >&times;</button>
                                        </div>
                        <div 
                            className="p-2"
                            onKeyDown={(e) => {
                                // เมื่อกด Enter ใน input field ใดๆ จะ save
                                if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.altKey) {
                                    // ตรวจสอบว่า focus อยู่ที่ input, textarea, หรือ select
                                    const target = e.target;
                                    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
                                        e.preventDefault();
                                        handleSaveSettings();
                                    }
                                }
                            }}
                        >
                            
                            {/* Convert to FRM Button */}
                            <div className="mb-2 pb-2 border-b space-y-1">
                                <button
                                    onClick={() => {
                                        const frmCode = convertObjectToFrm(editingObject.obj, editingObject.band);
                                        setObjectFrmCode(frmCode);
                                    }}
                                    className="w-full px-2 py-1 bg-indigo-500 text-white rounded hover:bg-indigo-600 text-xs font-medium"
                                >
                                    🔄 แปลงเป็น FRM Code
                                </button>
                                <button
                                    onClick={async () => {
                                        // โหลด conditional attributes ที่ตรงกับ band ของ object
                                        try {
                                            const response = await fetch(`/admin/frm-editor/conditions?unique_only=true`, {
                                                method: 'GET',
                                                headers: {
                                                    'Content-Type': 'application/json',
                                                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                                                },
                                            });
                                            if (response.ok) {
                                                const data = await response.json();
                                                if (data.success) {
                                                    // กรองเฉพาะ conditional attributes ที่ตรงกับ band ของ object
                                                    const bandConditions = data.data[editingObject.band] || [];
                                                    setAvailableConditionalAttributes(bandConditions);
                                                    setShowConditionalAttributeModal(true);
                                                } else {
                                                    alert('ไม่สามารถโหลด conditional attributes ได้');
                                                }
                                            } else {
                                                alert('เกิดข้อผิดพลาดในการโหลด conditional attributes');
                                            }
                                        } catch (error) {
                                            console.error('Error loading conditional attributes:', error);
                                            alert('เกิดข้อผิดพลาดในการโหลด conditional attributes');
                                        }
                                    }}
                                    className="w-full px-2 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-xs font-medium"
                                >
                                    ➕ เพิ่ม Conditional Attribute
                                </button>
                            </div>
                            
                            {/* FRM Code Display */}
                            {objectFrmCode && (
                                <div className="mb-2 pb-2 border-b">
                                    <label className="block text-xs font-medium mb-1">FRM Code:</label>
                                    <textarea
                                        value={objectFrmCode}
                                        readOnly
                                        className="w-full border rounded px-2 py-1 font-mono text-xs"
                                        rows="4"
                                        onClick={(e) => e.target.select()}
                                    />
                                    <button
                                        onClick={() => {
                                            navigator.clipboard.writeText(objectFrmCode);
                                            alert('คัดลอก FRM Code แล้ว');
                                        }}
                                        className="mt-1 w-full px-2 py-1 bg-gray-500 text-white rounded hover:bg-gray-600 text-xs"
                                    >
                                        📋 คัดลอก
                                    </button>
                                </div>
                            )}
                            
                            {/* Properties Form */}
                                            <div className="space-y-1.5">
                                {/* Common Properties */}
                                                    <div>
                                    <label className="block text-xs font-medium mb-1">Name</label>
                                    <input 
                                        type="text" 
                                        value={editingObject.obj.name || ''} 
                                        onChange={(e) => {
                                            const newObj = { ...editingObject.obj, name: e.target.value };
                                            setEditingObject(prev => ({ ...prev, obj: newObj }));
                                        }}
                                        className="w-full border rounded px-2 py-1 text-xs"
                                    />
                                                                </div>
                                
                                {/* Position */}
                                {editingObject.obj.type === 'line' ? (
                                    <>
                                        {(() => {
                                            // เก็บค่าเดิมเมื่อเปิด editing panel ครั้งแรก
                                            if (!originalLineValues) {
                                                const initialValues = {
                                                    x1: editingObject.obj.x1 || 0,
                                                    x2: editingObject.obj.x2 || 0,
                                                    y1: editingObject.obj.y1 || 0,
                                                    y2: editingObject.obj.y2 || 0
                                                };
                                                setOriginalLineValues(initialValues);
                                                previousLineValuesRef.current = { ...initialValues };
                                                
                                                // เก็บทิศทางของเส้นครั้งแรก (ไม่ให้เปลี่ยนเมื่อแก้ไขค่า)
                                                const initialIsHorizontal = Math.abs((initialValues.x2 || 0) - (initialValues.x1 || 0)) >= Math.abs((initialValues.y2 || 0) - (initialValues.y1 || 0));
                                                lineOrientationRef.current = initialIsHorizontal;
                                            }
                                            
                                            // อัพเดท previous values ถ้ายังไม่มี
                                            if (!previousLineValuesRef.current) {
                                                previousLineValuesRef.current = {
                                                    x1: editingObject.obj.x1 || 0,
                                                    x2: editingObject.obj.x2 || 0,
                                                    y1: editingObject.obj.y1 || 0,
                                                    y2: editingObject.obj.y2 || 0
                                                };
                                            }
                                            
                                            // ใช้ทิศทางที่เก็บไว้ครั้งแรก (ไม่คำนวณใหม่) - เพื่อไม่ให้ toggle สลับเมื่อกดปุ่ม + -
                                            const isHorizontal = lineOrientationRef.current !== null ? lineOrientationRef.current : (Math.abs((editingObject.obj.x2 || 0) - (editingObject.obj.x1 || 0)) >= Math.abs((editingObject.obj.y2 || 0) - (editingObject.obj.y1 || 0)));
                                            
                                            return (
                                                <>
                                                    {/* Sync Settings */}
                                                    <div className="mb-2">
                                                        <div className="text-xs mb-1.5 text-gray-700">จัดการ line:</div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs text-gray-600">ตำแหน่ง</span>
                                                            <label className="relative inline-flex items-center cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={lineSyncSettings.syncAxis}
                                                                    onChange={(e) => setLineSyncSettings(prev => ({ ...prev, syncAxis: e.target.checked }))}
                                                                    className="sr-only peer"
                                                                />
                                                                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                                                            </label>
                                                            <span className="text-xs text-gray-600 ml-2">ความยาว</span>
                                                            <label className="relative inline-flex items-center cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={lineSyncSettings.syncLength}
                                                                    onChange={(e) => setLineSyncSettings(prev => ({ ...prev, syncLength: e.target.checked }))}
                                                                    className="sr-only peer"
                                                                />
                                                                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                                                            </label>
                                                        </div>
                                                    </div>
                                                    
                                                    <div className="mb-2">
                                                        <label className="block text-xs font-medium mb-1.5 text-gray-700">จุดเริ่มต้น (Start Point)</label>
                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                                <label className="block text-xs font-medium mb-1">X1</label>
                                        <input 
                                            type="number" 
                                                                    value={editingObject.obj.x1 || 0}
                                                                    style={{
                                                                        WebkitAppearance: 'textfield',
                                                                        MozAppearance: 'textfield'
                                                                    }}
                                                                    className="w-full border rounded px-2 py-1 text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]" 
                                                                    onChange={(e) => {
                                                                        const inputVal = e.target.value;
                                                                        if (inputVal === '' || inputVal === '-') {
                                                                            // อนุญาตให้พิมพ์ว่างหรือเครื่องหมายลบชั่วคราว
                                                                            return;
                                                                        }
                                                                        const val = parseInt(inputVal);
                                                                        if (isNaN(val)) return;
                                                                        
                                                                        const newObj = { ...editingObject.obj, x1: val };
                                                                        
                                                                        if (!isHorizontal && lineSyncSettings.syncAxis) {
                                                                            // แนวตั้ง: sync แกน X (x1 = x2)
                                                                            newObj.x2 = val;
                                                                        }
                                                                        
                                                                        if (isHorizontal && lineSyncSettings.syncLength && originalLineLength !== null) {
                                                                            // แนวนอน: sync ความยาว (x2 = x1 + originalLength)
                                                                            newObj.x2 = val + originalLineLength;
                                                                        }
                                                                        
                                                                        // อัพเดท previous values
                                                                        previousLineValuesRef.current = { 
                                                                            ...previousLineValuesRef.current, 
                                                                            x1: val,
                                                                            x2: newObj.x2 || editingObject.obj.x2 || 0
                                                                        };
                                                                        
                                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                                    }}
                                                                    onBlur={(e) => {
                                                                        // เมื่อ focus ออก ให้แน่ใจว่าค่าเป็นตัวเลข
                                                                        const val = parseInt(e.target.value) || 0;
                                                                        if (editingObject.obj.x1 !== val) {
                                                                            const newObj = { ...editingObject.obj, x1: val };
                                                                            
                                                                            if (!isHorizontal && lineSyncSettings.syncAxis) {
                                                                                // แนวตั้ง: sync แกน X (x1 = x2)
                                                                                newObj.x2 = val;
                                                                            }
                                                                            
                                                                            if (isHorizontal && lineSyncSettings.syncLength && originalLineLength !== null) {
                                                                                // แนวนอน: sync ความยาว (x2 = x1 + originalLength)
                                                                                newObj.x2 = val + originalLineLength;
                                                                            }
                                                                            
                                                                            setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                                        }
                                                                    }}
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs font-medium mb-1">Y1</label>
                                                                <input 
                                                                    type="number" 
                                                                    value={editingObject.obj.y1 || 0}
                                                                    style={{
                                                                        WebkitAppearance: 'textfield',
                                                                        MozAppearance: 'textfield'
                                                                    }}
                                                                    className="w-full border rounded px-2 py-1 text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]" 
                                                                    onChange={(e) => {
                                                                        const inputVal = e.target.value;
                                                                        if (inputVal === '' || inputVal === '-') {
                                                                            // อนุญาตให้พิมพ์ว่างหรือเครื่องหมายลบชั่วคราว
                                                                            return;
                                                                        }
                                                                        const val = parseInt(inputVal);
                                                                        if (isNaN(val)) return;
                                                                        
                                                                        const newObj = { ...editingObject.obj, y1: val };
                                                                        
                                                                        if (isHorizontal && lineSyncSettings.syncAxis) {
                                                                            // แนวนอน: sync แกน Y (y1 = y2)
                                                                            newObj.y2 = val;
                                                                        }
                                                                        
                                                                        if (!isHorizontal && lineSyncSettings.syncLength && originalLineLength !== null) {
                                                                            // แนวตั้ง: sync ความยาว (y2 = y1 + originalLength)
                                                                            newObj.y2 = val + originalLineLength;
                                                                        }
                                                                        
                                                                        // อัพเดท previous values (เก็บค่าก่อน sync)
                                                                        previousLineValuesRef.current = { 
                                                                            ...previousLineValuesRef.current, 
                                                                            y1: val,
                                                                            y2: newObj.y2 || editingObject.obj.y2 || 0
                                                                        };
                                                                        
                                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                                    }}
                                                                    onBlur={(e) => {
                                                                        // เมื่อ focus ออก ให้แน่ใจว่าค่าเป็นตัวเลข
                                                                        const val = parseInt(e.target.value) || 0;
                                                                        if (editingObject.obj.y1 !== val) {
                                                                            const newObj = { ...editingObject.obj, y1: val };
                                                                            
                                                                            if (isHorizontal && lineSyncSettings.syncAxis) {
                                                                                // แนวนอน: sync แกน Y (y1 = y2)
                                                                                newObj.y2 = val;
                                                                            }
                                                                            
                                                                            if (!isHorizontal && lineSyncSettings.syncLength && originalLineLength !== null) {
                                                                                // แนวตั้ง: sync ความยาว (y2 = y1 + originalLength)
                                                                                newObj.y2 = val + originalLineLength;
                                                                            }
                                                                            
                                                                            setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                                        }
                                                                    }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="mb-2">
                                                        <label className="block text-xs font-semibold mb-1.5 text-gray-700">จุดสิ้นสุด (End Point)</label>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <div>
                                                                <label className="block text-xs font-medium mb-1">X2</label>
                                                                <input 
                                                                    type="number" 
                                                                    value={editingObject.obj.x2 || 0}
                                                                    style={{
                                                                        WebkitAppearance: 'textfield',
                                                                        MozAppearance: 'textfield'
                                                                    }}
                                                                    className="w-full border rounded px-2 py-1 text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]" 
                                                                    onChange={(e) => {
                                                                        const inputVal = e.target.value;
                                                                        if (inputVal === '' || inputVal === '-') {
                                                                            // อนุญาตให้พิมพ์ว่างหรือเครื่องหมายลบชั่วคราว
                                                                            return;
                                                                        }
                                                                        const val = parseInt(inputVal);
                                                                        if (isNaN(val)) return;
                                                                        
                                                                        const newObj = { ...editingObject.obj, x2: val };
                                                                        
                                                                        if (!isHorizontal && lineSyncSettings.syncAxis) {
                                                                            // แนวตั้ง: sync แกน X (x1 = x2)
                                                                            newObj.x1 = val;
                                                                        }
                                                                        
                                                                        if (isHorizontal && lineSyncSettings.syncLength && originalLineLength !== null) {
                                                                            // แนวนอน: sync ความยาว (x1 = x2 - originalLength)
                                                                            newObj.x1 = val - originalLineLength;
                                                                        }
                                                                        
                                                                        // อัพเดท previous values
                                                                        previousLineValuesRef.current = { 
                                                                            ...previousLineValuesRef.current, 
                                                                            x1: newObj.x1 || editingObject.obj.x1 || 0,
                                                                            x2: val
                                                                        };
                                                                        
                                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                                    }}
                                                                    onBlur={(e) => {
                                                                        // เมื่อ focus ออก ให้แน่ใจว่าค่าเป็นตัวเลข
                                                                        const val = parseInt(e.target.value) || 0;
                                                                        if (editingObject.obj.x2 !== val) {
                                                                            const newObj = { ...editingObject.obj, x2: val };
                                                                            
                                                                            if (!isHorizontal && lineSyncSettings.syncAxis) {
                                                                                // แนวตั้ง: sync แกน X (x1 = x2)
                                                                                newObj.x1 = val;
                                                                            }
                                                                            
                                                                            if (isHorizontal && lineSyncSettings.syncLength && originalLineLength !== null) {
                                                                                // แนวนอน: sync ความยาว (x1 = x2 - originalLength)
                                                                                newObj.x1 = val - originalLineLength;
                                                                            }
                                                                            
                                                                            setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                                        }
                                                                    }}
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs font-medium mb-1">Y2</label>
                                                                <input 
                                                                    type="number" 
                                                                    value={editingObject.obj.y2 || 0}
                                                                    style={{
                                                                        WebkitAppearance: 'textfield',
                                                                        MozAppearance: 'textfield'
                                                                    }}
                                                                    className="w-full border rounded px-2 py-1 text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]" 
                                                                    onChange={(e) => {
                                                                        const inputVal = e.target.value;
                                                                        if (inputVal === '' || inputVal === '-') {
                                                                            // อนุญาตให้พิมพ์ว่างหรือเครื่องหมายลบชั่วคราว
                                                                            return;
                                                                        }
                                                                        const val = parseInt(inputVal);
                                                                        if (isNaN(val)) return;
                                                                        
                                                                        const newObj = { ...editingObject.obj, y2: val };
                                                                        
                                                                        if (isHorizontal && lineSyncSettings.syncAxis) {
                                                                            // แนวนอน: sync แกน Y (y1 = y2)
                                                                            newObj.y1 = val;
                                                                        }
                                                                        
                                                                        if (!isHorizontal && lineSyncSettings.syncLength && originalLineLength !== null) {
                                                                            // แนวตั้ง: sync ความยาว (y1 = y2 - originalLength)
                                                                            newObj.y1 = val - originalLineLength;
                                                                        }
                                                                        
                                                                        // อัพเดท previous values (เก็บค่าก่อน sync)
                                                                        previousLineValuesRef.current = { 
                                                                            ...previousLineValuesRef.current, 
                                                                            y1: newObj.y1 || editingObject.obj.y1 || 0,
                                                                            y2: val
                                                                        };
                                                                        
                                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                                    }}
                                                                    onBlur={(e) => {
                                                                        // เมื่อ focus ออก ให้แน่ใจว่าค่าเป็นตัวเลข
                                                                        const val = parseInt(e.target.value) || 0;
                                                                        if (editingObject.obj.y2 !== val) {
                                                                            const newObj = { ...editingObject.obj, y2: val };
                                                                            
                                                                            if (isHorizontal && lineSyncSettings.syncAxis) {
                                                                                // แนวนอน: sync แกน Y (y1 = y2)
                                                                                newObj.y1 = val;
                                                                            }
                                                                            
                                                                            if (!isHorizontal && lineSyncSettings.syncLength && originalLineLength !== null) {
                                                                                // แนวตั้ง: sync ความยาว (y1 = y2 - originalLength)
                                                                                newObj.y1 = val - originalLineLength;
                                                                            }
                                                                            
                                                                            setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                                        }
                                                                    }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </>
                                            );
                                        })()}
                                    </>
                                ) : (
                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                        <label className="block text-xs font-medium mb-1">X</label>
                                        <input 
                                            type="number" 
                                                value={editingObject.obj.x || 0} 
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value);
                                                    const newObj = { ...editingObject.obj, x: val };
                                                setEditingObject(prev => ({ ...prev, obj: newObj }));
                                            }}
                                            className="w-full border rounded px-2 py-1"
                                        />
                                                                </div>
                                                    <div>
                                        <label className="block text-xs font-medium mb-1">Y</label>
                                        <input 
                                            type="number" 
                                                value={editingObject.obj.y || 0} 
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value);
                                                    const newObj = { ...editingObject.obj, y: val };
                                                setEditingObject(prev => ({ ...prev, obj: newObj }));
                                            }}
                                            className="w-full border rounded px-2 py-1"
                                        />
                                            </div>
                                        </div>
                                )}
                                        
                                {/* Type-specific Properties */}
                                {editingObject.obj.type === 'text' && (
                                    <>
                                        <div>
                                            <label className="block text-xs font-medium mb-1">Text Content</label>
                                            <textarea 
                                                value={editingObject.obj.text || ''} 
                                                onChange={(e) => {
                                                    const newObj = { ...editingObject.obj, text: e.target.value };
                                                    setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                }}
                                                className="w-full border rounded px-2 py-1 text-xs"
                                                rows="3"
                                            />
                                                                </div>
                                        <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                <label className="block text-xs font-medium mb-1">Font Size</label>
                                                <input 
                                                    type="number" 
                                                    // fontSize เก็บเป็นค่าบวก
                                                    value={editingObject.obj.fontSize || 10} 
                                                    onChange={(e) => {
                                                        // รับค่าจาก user (เป็นค่าบวก)
                                                        const newFontSize = parseInt(e.target.value) || 10;
                                                        const newObj = { ...editingObject.obj, fontSize: newFontSize };
                                                        
                                                        // Auto-adjust height based on fontSize and content
                                                        const content = newObj.text || newObj.name || newObj.expression || '';
                                                        const lines = content.toString().split('\n');
                                                        const lineHeight = newFontSize * 1.5; // 1.5× fontSize per line
                                                        const minHeight = lines.length > 0 ? lines.length * lineHeight : lineHeight;
                                                        
                                                        // Update height if current height is less than minimum required
                                                        const currentHeight = newObj.height || 0;
                                                        if (currentHeight < minHeight) {
                                                            newObj.height = Math.ceil(minHeight);
                                                        }
                                                        
                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                    }}
                                                    className="w-full border rounded px-2 py-1 text-xs"
                                />
                            </div>
                                            <div>
                                                <label className="block text-xs font-medium mb-1">Alignment</label>
                                                <select 
                                                    value={editingObject.obj.alignment || 0} 
                                                    onChange={(e) => {
                                                        const newObj = { ...editingObject.obj, alignment: parseInt(e.target.value) };
                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                    }}
                                                    className="w-full border rounded px-2 py-1 text-xs"
                                                >
                                                    <option value="0">Left</option>
                                                    <option value="1">Right</option>
                                                    <option value="2">Center</option>
                                                    <option value="3">Justify</option>
                                                </select>
                            </div>
                        </div>
                                        <div className="grid grid-cols-2 gap-2">
            <div>
                                                <label className="block text-xs font-medium mb-1">Width</label>
                                                <input 
                                                    type="number" 
                                                    value={editingObject.obj.width || 0} 
                                                    onChange={(e) => {
                                                        const newObj = { ...editingObject.obj, width: parseInt(e.target.value) };
                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                    }}
                                                    className="w-full border rounded px-2 py-1 text-xs"
                                                />
            </div>
                <div>
                                                <label className="block text-xs font-medium mb-1">Height</label>
                    <input
                        type="number"
                                                    value={editingObject.obj.height || 0} 
                                                    onChange={(e) => {
                                                        const newObj = { ...editingObject.obj, height: parseInt(e.target.value) };
                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                    }}
                                                    className="w-full border rounded px-2 py-1 text-xs"
                    />
                </div>
                                        </div>
                                    </>
                                )}
                                
                                {editingObject.obj.type === 'line' && (
                                    <>
                <div>
                                            <label className="block text-xs font-medium mb-1">ความยาวเส้น (Length)</label>
                    <input
                        type="number"
                                                min="100"
                                                value={(() => {
                                                    const dx = Math.abs(editingObject.obj.x2 - editingObject.obj.x1);
                                                    const dy = Math.abs(editingObject.obj.y2 - editingObject.obj.y1);
                                                    return Math.max(dx, dy);
                                                })()}
                                                onChange={(e) => {
                                                    const length = parseInt(e.target.value);
                                                    const isHorizontal = Math.abs(editingObject.obj.x2 - editingObject.obj.x1) >= Math.abs(editingObject.obj.y2 - editingObject.obj.y1);
                                                    
                                                    const newObj = { 
                                                        ...editingObject.obj,
                                                        x2: isHorizontal ? editingObject.obj.x1 + length : editingObject.obj.x1,
                                                        y2: isHorizontal ? editingObject.obj.y1 : editingObject.obj.y1 + length
                                                    };
                                                    setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                }}
                                                className="w-full border rounded px-2 py-1"
                                            />
                                            <small className="text-gray-500">หน่วย: FRM Units</small>
            </div>
            
                                        <div>
                                            <label className="block text-xs font-medium mb-1">แนวเส้น (Orientation)</label>
                                            <div className="flex gap-2">
                                                {(() => {
                                                    const isHorizontal = Math.abs(editingObject.obj.x2 - editingObject.obj.x1) >= Math.abs(editingObject.obj.y2 - editingObject.obj.y1);
                                                    return (
                                                        <>
                <button
                    type="button"
                                                    onClick={() => {
                                                        const length = Math.max(
                                                            Math.abs(editingObject.obj.x2 - editingObject.obj.x1),
                                                            Math.abs(editingObject.obj.y2 - editingObject.obj.y1)
                                                        );
                                                        const newObj = { 
                                                            ...editingObject.obj, 
                                                            x2: editingObject.obj.x1 + length,
                                                            y2: editingObject.obj.y1,
                                                            orientation: 'horizontal'
                                                        };
                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                        
                                                        // อัพเดท orientation ref และ sync settings
                                                        lineOrientationRef.current = true; // true = horizontal
                                                        setLineSyncSettings({ syncAxis: true }); // Reset sync เป็น default
                                                        
                                                        // อัพเดท original values สำหรับ sync logic
                                                        setOriginalLineValues({
                                                            x1: newObj.x1 || 0,
                                                            x2: newObj.x2 || 0,
                                                            y1: newObj.y1 || 0,
                                                            y2: newObj.y2 || 0
                                                        });
                                                        previousLineValuesRef.current = {
                                                            x1: newObj.x1 || 0,
                                                            x2: newObj.x2 || 0,
                                                            y1: newObj.y1 || 0,
                                                            y2: newObj.y2 || 0
                                                        };
                                                    }}
                                                                className={`flex-1 px-3 py-2 rounded text-xs font-medium ${
                                                                    isHorizontal
                                                                        ? 'bg-blue-500 text-white'
                                                                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                                                }`}
                                                            >
                                                                ↔️ แนวนอน
                </button>
                    <button
                        type="button"
                        onClick={() => {
                                                        const length = Math.max(
                                                            Math.abs(editingObject.obj.x2 - editingObject.obj.x1),
                                                            Math.abs(editingObject.obj.y2 - editingObject.obj.y1)
                                                        );
                                                        const newObj = { 
                                                            ...editingObject.obj, 
                                                            x2: editingObject.obj.x1,
                                                            y2: editingObject.obj.y1 + length,
                                                            orientation: 'vertical'
                                                        };
                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                        
                                                        // อัพเดท orientation ref และ sync settings
                                                        lineOrientationRef.current = false; // false = vertical
                                                        setLineSyncSettings({ syncAxis: true }); // Reset sync เป็น default
                                                        
                                                        // อัพเดท original values สำหรับ sync logic
                                                        setOriginalLineValues({
                                                            x1: newObj.x1 || 0,
                                                            x2: newObj.x2 || 0,
                                                            y1: newObj.y1 || 0,
                                                            y2: newObj.y2 || 0
                                                        });
                                                        previousLineValuesRef.current = {
                                                            x1: newObj.x1 || 0,
                                                            x2: newObj.x2 || 0,
                                                            y1: newObj.y1 || 0,
                                                            y2: newObj.y2 || 0
                                                        };
                                                    }}
                                                                className={`flex-1 px-3 py-2 rounded text-xs font-medium ${
                                                                    !isHorizontal
                                                                        ? 'bg-blue-500 text-white'
                                                                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                                                }`}
                                                            >
                                                                ↕️ แนวตั้ง
                    </button>
                                                        </>
                                                    );
                                                })()}
            </div>
                                        </div>
                                        
                <div>
                                            <label className="block text-xs font-medium mb-1">ความหนาเส้น (Thickness)</label>
                    <input
                        type="number"
                                                min="0"
                                                max="104"
                                                value={editingObject.obj.strokeWidth || 26} 
                                                onChange={(e) => {
                                                    const newObj = { ...editingObject.obj, strokeWidth: parseInt(e.target.value) };
                                                    setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                }}
                                                className="w-full border rounded px-2 py-1"
                                            />
                                            <small className="text-gray-500">
                                                {editingObject.obj.strokeWidth || 26} units ({((editingObject.obj.strokeWidth || 26) * STROKE_SCALE).toFixed(2)}px)
                                            </small>
                </div>
                                    </>
                                )}
                                
                                {editingObject.obj.type === 'rectangle' && (
                                    <>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-xs font-medium mb-1">Width</label>
                                                <input 
                                                    type="number" 
                                                    value={editingObject.obj.width || 0} 
                                                    onChange={(e) => {
                                                        const newObj = { ...editingObject.obj, width: parseInt(e.target.value) };
                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                    }}
                                                    className="w-full border rounded px-2 py-1 text-xs"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium mb-1">Height</label>
                                                <input 
                                                    type="number" 
                                                    value={editingObject.obj.height || 0} 
                                                    onChange={(e) => {
                                                        const newObj = { ...editingObject.obj, height: parseInt(e.target.value) };
                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                    }}
                                                    className="w-full border rounded px-2 py-1 text-xs"
                                                />
                                            </div>
                                        </div>
                                        
                                        <div>
                                            <label className="block text-xs font-medium mb-1">ความหนาเส้นขอบ (Pen Width)</label>
                                            <input
                                                type="number"
                                                min="0"
                                                max="104"
                                                value={editingObject.obj.penWidth !== undefined ? editingObject.obj.penWidth : 26} 
                                                onChange={(e) => {
                                                    const newObj = { ...editingObject.obj, penWidth: parseInt(e.target.value) || 26 };
                                                    setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                }}
                                                className="w-full border rounded px-2 py-1"
                                            />
                                            <small className="text-gray-500">
                                                {editingObject.obj.penWidth || 26} units ({((editingObject.obj.penWidth || 26) * STROKE_SCALE).toFixed(2)}px)
                                            </small>
                                        </div>
                                        
                                        <div>
                                            <label className="block text-xs font-medium mb-1">สีเส้นขอบ (Pen Color)</label>
                                            <input
                                                type="number"
                                                value={editingObject.obj.penColor !== undefined ? editingObject.obj.penColor : 0} 
                                                onChange={(e) => {
                                                    const newObj = { ...editingObject.obj, penColor: parseInt(e.target.value) || 0 };
                                                    setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                }}
                                                className="w-full border rounded px-2 py-1"
                                            />
                                            <small className="text-gray-500">
                                                0 = สีดำ, 16777215 = สีขาว (PowerBuilder BGR format)
                                            </small>
                                        </div>
                                        
                                        <div>
                                            <label className="block text-xs font-medium mb-1">สีพื้นหลัง (Brush Color)</label>
                                            <input
                                                type="number"
                                                value={editingObject.obj.brushColor !== undefined ? editingObject.obj.brushColor : 16777215} 
                                                onChange={(e) => {
                                                    const newObj = { ...editingObject.obj, brushColor: parseInt(e.target.value) || 16777215 };
                                                    setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                }}
                                                className="w-full border rounded px-2 py-1"
                                            />
                                            <small className="text-gray-500">
                                                0 = สีดำ, 16777215 = สีขาว (PowerBuilder BGR format)
                                            </small>
                                        </div>
                                        
                                        <div>
                                            <label className="block text-xs font-medium mb-1">Pattern พื้นหลัง (Brush Hatch)</label>
                                            <input
                                                type="number"
                                                min="0"
                                                max="10"
                                                value={editingObject.obj.brushHatch !== undefined ? editingObject.obj.brushHatch : 0} 
                                                onChange={(e) => {
                                                    const newObj = { ...editingObject.obj, brushHatch: parseInt(e.target.value) || 0 };
                                                    setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                }}
                                                className="w-full border rounded px-2 py-1"
                                            />
                                            <small className="text-gray-500">
                                                0 = Solid (ทึบ), 1-10 = Pattern ต่างๆ
                                            </small>
                </div>
                                    </>
                                )}
                                
                                {editingObject.obj.type === 'compute' && (
                                    <>
                <div>
                                            <label className="block text-xs font-medium mb-1">Select Compute Template</label>
                                            <select 
                                                onChange={(e) => {
                                                    if (e.target.value) {
                                                        const selected = computeExpressions.find(c => c.name === e.target.value);
                                                        if (selected) {
                                                            // Update both name and expression
                                                            const newObj = { 
                                                                ...editingObject.obj, 
                                                                name: selected.name,
                                                                expression: selected.expression 
                                                            };
                                                            setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                        }
                                                    }
                                                }}
                                                className="w-full border rounded px-2 py-1 mb-2"
                                            >
                                                <option value="">-- Select from FRM --</option>
                                                {computeExpressions.map(c => (
                                                    <option key={c.name} value={c.name}>
                                                        {c.name} ({c.band})
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium mb-1">Expression (or type custom)</label>
                                            <textarea 
                                                value={editingObject.obj.expression || ''} 
                                                onChange={(e) => {
                                                    const newObj = { ...editingObject.obj, expression: e.target.value };
                                                    setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                }}
                                                className="w-full border rounded px-2 py-1"
                                                rows="3"
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-xs font-medium mb-1">Width</label>
                    <input
                        type="number"
                                                    value={editingObject.obj.width || 0} 
                                                    onChange={(e) => {
                                                        const newObj = { ...editingObject.obj, width: parseInt(e.target.value) };
                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                    }}
                                                    className="w-full border rounded px-2 py-1 text-xs"
                    />
                </div>
                <div>
                                                <label className="block text-xs font-medium mb-1">Height</label>
                    <input
                        type="number"
                                                    value={editingObject.obj.height || 0} 
                                                    onChange={(e) => {
                                                        const newObj = { ...editingObject.obj, height: parseInt(e.target.value) };
                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                    }}
                                                    className="w-full border rounded px-2 py-1 text-xs"
                    />
                </div>
                                        </div>
                                        
                                        <div className="grid grid-cols-2 gap-2">
                <div>
                                                <label className="block text-xs font-medium mb-1">Font Size</label>
                    <input
                        type="number"
                                                    min="6"
                                                    max="72"
                                                    // fontSize เก็บเป็นค่าบวก
                                                    value={editingObject.obj.fontSize || 10} 
                                                    onChange={(e) => {
                                                        // รับค่าจาก user (เป็นค่าบวก)
                                                        const newFontSize = parseInt(e.target.value) || 10;
                                                        const newObj = { ...editingObject.obj, fontSize: newFontSize };
                                                        
                                                        // Auto-adjust height based on fontSize and content
                                                        const content = newObj.text || newObj.name || newObj.expression || '';
                                                        const lines = content.toString().split('\n');
                                                        const lineHeight = newFontSize * 1.5; // 1.5× fontSize per line
                                                        const minHeight = lines.length > 0 ? lines.length * lineHeight : lineHeight;
                                                        
                                                        // Update height if current height is less than minimum required
                                                        const currentHeight = newObj.height || 0;
                                                        if (currentHeight < minHeight) {
                                                            newObj.height = Math.ceil(minHeight);
                                                        }
                                                        
                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                    }}
                                                    className="w-full border rounded px-2 py-1 text-xs"
                    />
                </div>
                                            <div>
                                                <label className="block text-xs font-medium mb-1">Alignment</label>
                                                <select 
                                                    value={editingObject.obj.alignment || 0} 
                                                    onChange={(e) => {
                                                        const newObj = { ...editingObject.obj, alignment: parseInt(e.target.value) };
                                                        setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                    }}
                                                    className="w-full border rounded px-2 py-1 text-xs"
                                                >
                                                    <option value="0">Left</option>
                                                    <option value="1">Right</option>
                                                    <option value="2">Center</option>
                                                    <option value="3">Justify</option>
                                                </select>
            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                            
                            {/* Action Buttons */}
                            <div className="flex justify-end gap-2 mt-2">
                <button
                                    onClick={() => setEditingObject(null)}
                                    className="px-2 py-1 text-xs border rounded hover:bg-gray-100"
                >
                                    Cancel
                </button>
                <button
                                    onClick={handleSaveSettings}
                                    className="px-3 py-1.5 bg-blue-500 text-white rounded hover:bg-blue-600 text-xs"
                                >
                                    Save
                </button>
            </div>
                        </div>
                    </div>
                    )}
                </div>
                )}

                {/* Conditional Attribute Selection Modal */}
                {showConditionalAttributeModal && editingObject && (
                    <div 
                        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]" 
                                    onClick={() => {
                            setShowConditionalAttributeModal(false);
                            setAvailableConditionalAttributes([]);
                        }}
                    >
                        <div 
                            className="bg-white rounded-lg shadow-xl p-6 w-[90vw] max-w-4xl max-h-[90vh] overflow-y-auto" 
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold">
                                    ➕ เพิ่ม Conditional Attribute - {editingObject.band.toUpperCase()} Band
                                </h2>
                                <button 
                                    onClick={() => {
                                        setShowConditionalAttributeModal(false);
                                        setAvailableConditionalAttributes([]);
                                    }} 
                                    className="text-gray-500 hover:text-gray-700 text-2xl"
                                >
                                    &times;
                                </button>
                            </div>

                            <div className="mb-4 text-sm text-gray-600">
                                เลือก Conditional Attribute ที่ต้องการเพิ่มไปยัง Object: <strong>{editingObject.obj.name || editingObject.obj.type}</strong>
                            </div>

                            {availableConditionalAttributes.length === 0 ? (
                                <div className="text-center py-8 text-gray-500">
                                    ไม่มี Conditional Attributes สำหรับ Band นี้
                                </div>
                            ) : (
                                <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                                    {availableConditionalAttributes.map((cond, idx) => {
                                        const conditionKey = `${editingObject.band}_${cond.condition_type || cond.attribute_name}_${idx}`;
                                        const isExpanded = expandedConditions.has(conditionKey);
                                        
                                        return (
                                            <div key={idx} className="border border-gray-200 rounded-lg bg-white hover:shadow-md transition-shadow">
                                                {/* Header - คลิกเพื่อเลือก */}
                                                <div className="p-3 flex items-center justify-between">
                                                    <div className="flex-1 min-w-0">
                                                        <div className="font-semibold text-blue-700 truncate">
                                                            {cond.description || cond.condition_type || cond.attribute_name}
                                                        </div>
                                                        <div className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                                                            <span className="font-mono bg-gray-100 px-1 rounded">[{cond.condition_type || cond.attribute_name}]</span>
                                                            {cond.usage_count && (
                                                                <span className="text-gray-600">({cond.usage_count} ครั้ง)</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2 ml-4">
                                                        <button
                                                            onClick={() => {
                                                                // เพิ่ม conditional attribute ลงใน object
                                                                const newObj = { ...editingObject.obj };
                                                                if (!newObj.conditionalAttributes) {
                                                                    newObj.conditionalAttributes = {};
                                                                }
                                                                
                                                                // ใช้ attribute_value จากฐานข้อมูลโดยตรง (ถ้ามี)
                                                                // หรือสร้างจาก condition_expression (ถ้าไม่มี attribute_value)
                                                                let attrValue = '';
                                                                if (cond.attribute_value) {
                                                                    // ใช้ค่า attribute_value จากฐานข้อมูลโดยตรง
                                                                    // รูปแบบ: "0~tif( trandetailitem_fprocess = -1,1,0 )" หรือ "1~t0"
                                                                    attrValue = cond.attribute_value;
                                                                } else if (cond.condition_expression) {
                                                                    // สร้าง attribute value จาก condition_expression
                                                                    // ถ้าเป็น ~tif ให้สร้างเป็น "0~tif(...)"
                                                                    // ถ้าเป็น ~t ให้สร้างเป็น "1~t expression"
                                                                    if (cond.condition_expression.includes('~tif')) {
                                                                        // แยก expression จาก ~tif
                                                                        const match = cond.condition_expression.match(/~tif\s*\(([^)]+)\)/);
                                                                        if (match) {
                                                                            attrValue = `0~tif(${match[1]})`;
                                                                        } else {
                                                                            attrValue = `0~tif(1=1,1,0)`;
                                                                        }
                                                                    } else if (cond.condition_expression.includes('~t')) {
                                                                        // แยก expression จาก ~t
                                                                        const match = cond.condition_expression.match(/~t\s*(.+)/);
                                                                        if (match) {
                                                                            attrValue = `1~t${match[1]}`;
                                                                        } else {
                                                                            attrValue = `1~t0`;
                                                                        }
                                                                    } else {
                                                                        attrValue = `0~${cond.condition_expression}`;
                                                                    }
                                                                } else {
                                                                    // ถ้าไม่มีทั้ง attribute_value และ condition_expression ให้ใช้ค่า default
                                                                    attrValue = `0~tif(1=1,1,0)`;
                                                                }
                                                                
                                                                // เพิ่ม conditional attribute
                                                                newObj.conditionalAttributes[cond.attribute_name] = attrValue;
                                                                
                                                                // อัปเดต editingObject
                                                                setEditingObject(prev => ({ ...prev, obj: newObj }));
                                                                
                                                                // แสดงข้อความสำเร็จ
                                                                alert(`เพิ่ม Conditional Attribute "${cond.attribute_name}" เรียบร้อยแล้ว\nค่า: ${attrValue}`);
                                                                
                                                                // ปิด modal
                                                                setShowConditionalAttributeModal(false);
                                                                setAvailableConditionalAttributes([]);
                                                            }}
                                                            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 text-sm font-medium"
                                                        >
                                                            ✅ เพิ่ม
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                const newExpanded = new Set(expandedConditions);
                                                                if (isExpanded) {
                                                                    newExpanded.delete(conditionKey);
                                                                } else {
                                                                    newExpanded.add(conditionKey);
                                                                }
                                                                setExpandedConditions(newExpanded);
                                                            }}
                                                            className="px-2 py-2 text-gray-400 hover:text-gray-600"
                                                        >
                                                            <svg
                                                                className={`w-5 h-5 transition-transform ${isExpanded ? 'transform rotate-180' : ''}`}
                                                                fill="none"
                                                                stroke="currentColor"
                                                                viewBox="0 0 24 24"
                                                            >
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </div>
                                                
                                                {/* Details - แสดงเมื่อ expand */}
                                                {isExpanded && (
                                                    <div className="px-3 pb-3 pt-2 border-t border-gray-100 bg-gray-50 rounded-b-lg">
                                                        <div className="space-y-2 text-xs">
                                                            <div>
                                                                <span className="font-semibold text-gray-600">Attribute:</span>
                                                                <span className="ml-2 font-mono text-gray-800">{cond.attribute_name}</span>
                                                            </div>
                                                            {cond.condition_type && (
                                                                <div>
                                                                    <span className="font-semibold text-gray-600">Type:</span>
                                                                    <span className="ml-2 font-mono text-purple-700 bg-purple-50 px-1 rounded">{cond.condition_type}</span>
                                                                </div>
                                                            )}
                                                            {cond.condition_expression && (
                                                                <div>
                                                                    <span className="font-semibold text-gray-600">Expression:</span>
                                                                    <div className="mt-1 p-2 bg-gray-100 rounded border border-gray-200 font-mono text-xs text-gray-800 break-all max-h-32 overflow-y-auto">
                                                                        {cond.condition_expression}
                                                                    </div>
                                                                </div>
                                                            )}
                                                            {cond.description && (
                                                                <div>
                                                                    <span className="font-semibold text-gray-600">Description:</span>
                                                                    <div className="mt-1 text-gray-700">{cond.description}</div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            <div className="mt-6 flex justify-end">
                                <button
                                    onClick={() => {
                                        setShowConditionalAttributeModal(false);
                                        setAvailableConditionalAttributes([]);
                                    }}
                                    className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
                                >
                                    ❌ ยกเลิก
                </button>
            </div>
                        </div>
                    </div>
                )}

                {/* Save As Modal */}
                {showSaveModal && frmData && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowSaveModal(false)}>
                        <div className="bg-white rounded-lg shadow-xl p-6 w-[600px] max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold">💾 Save As - บันทึกไฟล์ใหม่</h2>
                                <button onClick={() => setShowSaveModal(false)} className="text-gray-500 hover:text-gray-700 text-2xl">×</button>
                            </div>
                            
                            <div className="space-y-4">
                                {/* ข้อมูลเดิม vs ใหม่ */}
                                <div className="bg-gray-50 p-4 rounded border">
                                    <h3 className="font-semibold mb-2 text-gray-700">📋 กรอกข้อมูลฟอร์ม</h3>
                                    
                                    {/* File Name */}
                                    <div className="mb-3">
                                        <label className="block text-sm font-medium mb-1">ชื่อไฟล์ (File Name) <span className="text-red-500">*</span></label>
                                        <div className="grid grid-cols-2 gap-2 text-sm mb-2">
                                            <div className="bg-yellow-50 p-2 rounded border border-yellow-200">
                                                <span className="text-gray-500">เดิม:</span> <span className="font-semibold">{originalFileName}</span>
                                            </div>
                                            <div className="bg-green-50 p-2 rounded border border-green-200">
                                                <span className="text-gray-500">ใหม่:</span> <span className="font-semibold">{saveFormData.fileName}.FRM</span>
                                            </div>
                                        </div>
                                        <input 
                                            type="text" 
                                            value={saveFormData.fileName} 
                                            onChange={(e) => setSaveFormData(prev => ({ ...prev, fileName: e.target.value }))}
                                            className="w-full border rounded px-3 py-2"
                                            placeholder="ชื่อไฟล์ใหม่ (ไม่ต้องใส่ .FRM)"
                                        />
                                    </div>

                                    {/* Langth (ชื่อภาษาไทย) */}
                                    <div className="mb-3">
                                        <label className="block text-sm font-medium mb-1">ชื่อภาษาไทย (Langth) <span className="text-red-500">*</span></label>
                                        <div className="grid grid-cols-2 gap-2 text-sm mb-2">
                                            <div className="bg-yellow-50 p-2 rounded border border-yellow-200">
                                                <span className="text-gray-500">เดิม:</span> <span className="font-semibold">{frmData.metadata?.name || '-'}</span>
                                            </div>
                                            <div className="bg-green-50 p-2 rounded border border-green-200">
                                                <span className="text-gray-500">ใหม่:</span> <span className="font-semibold">{saveFormData.langth || '-'}</span>
                                            </div>
                                        </div>
                                        <input 
                                            type="text" 
                                            value={saveFormData.langth} 
                                            onChange={(e) => setSaveFormData(prev => ({ ...prev, langth: e.target.value }))}
                                            className="w-full border rounded px-3 py-2"
                                            placeholder="ชื่อภาษาไทย"
                                        />
                                    </div>

                                    {/* Langen (ชื่อภาษาอังกฤษ) */}
                                    <div className="mb-3">
                                        <label className="block text-sm font-medium mb-1">ชื่อภาษาอังกฤษ (Langen) <span className="text-red-500">*</span></label>
                                        <div className="grid grid-cols-2 gap-2 text-sm mb-2">
                                            <div className="bg-yellow-50 p-2 rounded border border-yellow-200">
                                                <span className="text-gray-500">เดิม:</span> <span className="font-semibold">{frmData.metadata?.name || '-'}</span>
                                            </div>
                                            <div className="bg-green-50 p-2 rounded border border-green-200">
                                                <span className="text-gray-500">ใหม่:</span> <span className="font-semibold">{saveFormData.langen || '-'}</span>
                                            </div>
                                        </div>
                                        <input 
                                            type="text" 
                                            value={saveFormData.langen} 
                                            onChange={(e) => setSaveFormData(prev => ({ ...prev, langen: e.target.value }))}
                                            className="w-full border rounded px-3 py-2"
                                            placeholder="ชื่อภาษาอังกฤษ"
                                        />
                                    </div>

                                    {/* Comment */}
                                    <div className="mb-3">
                                        <label className="block text-sm font-medium mb-1">หมายเหตุ (Comment)</label>
                                        <div className="grid grid-cols-2 gap-2 text-sm mb-2">
                                            <div className="bg-yellow-50 p-2 rounded border border-yellow-200">
                                                <span className="text-gray-500">เดิม:</span> <span className="font-semibold">{frmData.metadata?.comment || '-'}</span>
                                            </div>
                                            <div className="bg-green-50 p-2 rounded border border-green-200">
                                                <span className="text-gray-500">ใหม่:</span> <span className="font-semibold">{saveFormData.comment || '-'}</span>
                                            </div>
                                        </div>
                                        <textarea 
                                            value={saveFormData.comment} 
                                            onChange={(e) => setSaveFormData(prev => ({ ...prev, comment: e.target.value }))}
                                            className="w-full border rounded px-3 py-2"
                                            rows="3"
                                            placeholder="หมายเหตุ"
                                        />
                                    </div>
                                </div>

                                {/* Summary */}
                                <div className="bg-blue-50 p-4 rounded border border-blue-200">
                                    <h4 className="font-semibold text-blue-800 mb-2">📊 ข้อมูลที่จะบันทึก:</h4>
                                    <ul className="text-sm space-y-1 text-gray-700">
                                        <li>• ไฟล์ใหม่: <strong>{saveFormData.fileName}.FRM</strong></li>
                                        <li>• ชื่อภาษาไทย: <strong>{saveFormData.langth}</strong></li>
                                        <li>• ชื่อภาษาอังกฤษ: <strong>{saveFormData.langen}</strong></li>
                                        <li>• <span className="text-orange-600">⚠️ หมายเหตุ: จะบันทึกเฉพาะ metadata เท่านั้น (ยังไม่ export objects)</span></li>
                                    </ul>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-2 pt-4">
                                    <button 
                                        onClick={() => setShowSaveModal(false)}
                                        className="flex-1 px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
                                    >
                                        ยกเลิก
                                    </button>
                                    <button 
                                        onClick={handleSaveAs}
                                        className="flex-1 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                                    >
                                        💾 บันทึกไฟล์
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
