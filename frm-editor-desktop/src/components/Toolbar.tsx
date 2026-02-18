import React from 'react';
import { useEditorStore } from '../store/editorStore';
import { 
  Undo2, Redo2, Plus, Copy, Trash2, 
  Hand, LayoutTemplate, Eye, FileText 
} from 'lucide-react';
import clsx from 'clsx';

export const Toolbar: React.FC = () => {
  const { 
    undo, redo, futureStates, pastStates,
    tool, setTool, deleteSelected, selectedIds
  } = useEditorStore((state: any) => ({
    undo: state.undo,
    redo: state.redo,
    futureStates: state.futureStates,
    pastStates: state.pastStates,
    tool: state.tool,
    setTool: state.setTool,
    deleteSelected: state.deleteSelected,
    selectedIds: state.selectedIds
  }));

  const canUndo = pastStates.length > 0;
  const canRedo = futureStates.length > 0;
  const hasSelection = selectedIds.length > 0;

  return (
    <div className="h-12 border-b bg-white flex items-center px-4 justify-between shadow-sm">
      {/* Left: Title & File */}
      <div className="flex items-center gap-4">
        <h1 className="font-bold text-lg bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          FRM Editor
        </h1>
        {/* File info placeholder */}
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

        {/* Add Object */}
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm font-medium"
        >
          <Plus size={16} />
          เพิ่ม
        </button>

        {/* Actions (Context Aware) */}
        <button
          disabled={!hasSelection}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 text-gray-700 rounded-md hover:bg-gray-50 disabled:opacity-50 text-sm font-medium"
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

        {/* View Tools */}
        <button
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

        <button className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 text-gray-700 rounded-md hover:bg-gray-50 text-sm font-medium">
          <LayoutTemplate size={16} />
          เค้าโครง
        </button>

        <button className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 text-gray-700 rounded-md hover:bg-gray-50 text-sm font-medium">
          <Eye size={16} />
          มุมมอง
        </button>
      </div>
    </div>
  );
};
