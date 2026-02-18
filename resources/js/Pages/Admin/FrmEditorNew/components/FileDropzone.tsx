import React, { useCallback, useState } from 'react';
import { useEditorStore } from '../store/editorStore';
import { parseFrmFileViaApi } from '../services/api';

export const FileDropzone: React.FC = () => {
  const setFile = useEditorStore((s) => s.setFile);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleResult = useCallback(
    (result: Awaited<ReturnType<typeof parseFrmFileViaApi>>) => {
      if (result.success) {
        setFile(result.frmData, result.originalFilePath, result.originalFileName);
        setError(null);
      } else {
        setError(result.message);
      }
    },
    [setFile]
  );

  const onFile = useCallback(
    async (file: File | null) => {
      if (!file) return;
      const ext = file.name.toLowerCase().split('.').pop();
      if (ext !== 'frm') {
        setError('กรุณาเลือกไฟล์ .FRM เท่านั้น');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const result = await parseFrmFileViaApi(file);
        handleResult(result);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'เกิดข้อผิดพลาด');
      } finally {
        setLoading(false);
      }
    },
    [handleResult]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) onFile(file);
    },
    [onFile]
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const onInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      onFile(file ?? null);
      e.target.value = '';
    },
    [onFile]
  );

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 bg-gray-50">
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={`
          border-2 border-dashed rounded-xl p-12 text-center max-w-md w-full transition-colors
          ${dragOver ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300 bg-white'}
        `}
      >
        {loading ? (
          <div className="space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-500 border-t-transparent mx-auto" />
            <p className="text-gray-600">กำลังโหลดไฟล์ .FRM...</p>
          </div>
        ) : (
          <>
            <div className="text-4xl text-gray-400 mb-4">📄</div>
            <p className="text-gray-600 mb-2">ลากไฟล์ .FRM มาวางที่นี่</p>
            <p className="text-sm text-gray-500 mb-4">หรือ</p>
            <label className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 cursor-pointer text-sm font-medium">
              <input
                type="file"
                accept=".frm,.FRM"
                onChange={onInputChange}
                className="hidden"
              />
              เลือกไฟล์
            </label>
          </>
        )}
      </div>
      {error && (
        <p className="mt-4 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
