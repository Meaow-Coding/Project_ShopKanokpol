import { create } from 'zustand';
import { temporal } from 'zundo';
import { FrmData, FrmObject, FrmObjectType } from '../types/frm';

interface EditorState {
  frmData: FrmData | null;
  filePath: string | null;
  selectedIds: string[];
  zoom: number;
  pan: { x: number; y: number };
  tool: 'select' | 'pan' | 'add_text' | 'add_line' | 'add_rect' | 'add_compute';
  
  // Actions
  setFrmData: (data: FrmData | null) => void;
  setFilePath: (path: string | null) => void;
  selectObject: (id: string | null, multi?: boolean) => void;
  updateObject: (id: string, updates: Partial<FrmObject>) => void;
  addObject: (obj: FrmObject) => void;
  deleteSelected: () => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: { x: number; y: number }) => void;
  setTool: (tool: EditorState['tool']) => void;
}

export const useEditorStore = create<EditorState>()(
  temporal(
    (set, get) => ({
      frmData: null,
      filePath: null,
      selectedIds: [],
      zoom: 100,
      pan: { x: 0, y: 0 },
      tool: 'select',

      setFrmData: (data) => set({ frmData: data }),
      setFilePath: (path) => set({ filePath: path }),
      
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

      updateObject: (id, updates) => {
        const { frmData } = get();
        if (!frmData) return;

        const newBands = { ...frmData.bands };
        let found = false;

        // Find and update object in bands
        Object.keys(newBands).forEach((bandKey) => {
          const key = bandKey as keyof typeof newBands;
          const band = newBands[key];
          if (!band) return;

          const objIndex = band.objects.findIndex((o) => o._uniqueId === id);
          if (objIndex !== -1) {
            const updatedObjects = [...band.objects];
            updatedObjects[objIndex] = { ...updatedObjects[objIndex], ...updates };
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
        if (!frmData.bands[band]) return;

        const newBands = { ...frmData.bands };
        newBands[band] = {
          ...newBands[band],
          objects: [...newBands[band].objects, obj],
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

      setZoom: (zoom) => set({ zoom }),
      setPan: (pan) => set({ pan }),
      setTool: (tool) => set({ tool }),
    }),
    {
      limit: 100, // Undo history limit
      partialize: (state) => ({ frmData: state.frmData }), // Only track frmData changes
    }
  )
);
