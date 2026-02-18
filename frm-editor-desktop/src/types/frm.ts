export interface FrmMetadata {
  name?: string;
  headerHeight: number;
  detailHeight: number;
  footerHeight: number;
  summaryHeight?: number;
  marginTop: number;
  marginLeft: number;
  marginBottom?: number;
  detailRowHeight: number;
  orientation?: 'portrait' | 'landscape';
}

export type FrmObjectType = 'text' | 'line' | 'compute' | 'rectangle';

export interface FrmObject {
  _uniqueId?: string; // Internal ID for React keys
  type: FrmObjectType;
  name: string;
  band: 'header' | 'detail' | 'footer' | 'foreground' | 'summary';
  
  // Coordinates (Float for precision)
  x?: number;
  y?: number;
  x1?: number; // For lines
  y1?: number; // For lines
  x2?: number; // For lines
  y2?: number; // For lines
  width?: number;
  height?: number;
  
  // Text properties
  text?: string;
  expression?: string; // For compute
  fontSize?: number;
  fontFace?: string;
  fontWeight?: number;
  alignment?: number; // 0=Left, 1=Right, 2=Center
  
  // Appearance
  visible?: string;
  strokeWidth?: number; // For lines/rects
  penWidth?: number;
  penColor?: number;
  brushColor?: number;
  brushHatch?: number;
  
  // Conditional Attributes
  conditionalAttributes?: Record<string, string>;
}

export interface FrmBand {
  height: number;
  objects: FrmObject[];
}

export interface FrmData {
  metadata: FrmMetadata;
  bands: {
    header: FrmBand;
    detail: FrmBand;
    footer: FrmBand;
    foreground: FrmBand;
    summary?: FrmBand;
  };
}
