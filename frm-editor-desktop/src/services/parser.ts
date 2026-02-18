import { FrmData, FrmMetadata, FrmObject, FrmBand } from '../types/frm';

export function parseFrmFile(content: string): FrmData {
  const metadata = extractMetadata(content);
  
  const bands: FrmData['bands'] = {
    header: { height: metadata.headerHeight || 0, objects: [] },
    detail: { height: metadata.detailHeight || 0, objects: [] },
    footer: { height: metadata.footerHeight || 0, objects: [] },
    foreground: { height: 0, objects: [] },
    summary: { height: metadata.summaryHeight || 0, objects: [] },
  };

  const objects = extractObjects(content);
  
  objects.forEach((obj) => {
    const band = mapBandName(obj.band);
    if (bands[band]) {
      bands[band].objects.push(obj);
    }
  });

  return { metadata, bands };
}

export function generateFrmFile(data: FrmData): string {
  // TODO: Implement generator logic (reverse of parse)
  // This will need to reconstruct the .frm string format
  // Remember to apply Math.round() here for coordinates
  return '';
}

function extractMetadata(content: string): FrmMetadata {
  const metadata: FrmMetadata = {
    headerHeight: 0,
    detailHeight: 0,
    footerHeight: 0,
    marginTop: 0,
    marginLeft: 0,
    detailRowHeight: 500, // Default
  };

  // Helper to extract value by regex
  const extract = (pattern: RegExp) => {
    const match = content.match(pattern);
    return match ? parseInt(match[1]) : 0;
  };

  metadata.headerHeight = extract(/header\.height\s*=\s*"(\d+)"/);
  metadata.detailHeight = extract(/detail\.height\s*=\s*"(\d+)"/);
  metadata.footerHeight = extract(/footer\.height\s*=\s*"(\d+)"/);
  metadata.summaryHeight = extract(/summary\.height\s*=\s*"(\d+)"/);
  
  // Margins (often in print settings)
  // TODO: Refine regex based on actual FRM format
  
  return metadata;
}

function extractObjects(content: string): FrmObject[] {
  const objects: FrmObject[] = [];
  let offset = 0;
  
  // Simple regex-based extraction loop (simplified for skeleton)
  // In production, this needs the robust logic from the PHP/JS version
  // handling nested parentheses and attributes parsing
  
  // Mock implementation
  return objects;
}

function mapBandName(band: string): keyof FrmData['bands'] {
  const normalized = band.toLowerCase().trim();
  if (normalized.includes('header')) return 'header';
  if (normalized.includes('detail')) return 'detail';
  if (normalized.includes('footer')) return 'footer';
  if (normalized.includes('summary')) return 'summary';
  return 'foreground'; // Default fallback
}
