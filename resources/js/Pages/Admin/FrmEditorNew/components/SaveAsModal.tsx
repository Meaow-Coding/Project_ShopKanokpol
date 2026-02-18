import React, { useState, useEffect, useRef } from 'react';
import { saveFrmViaApi, downloadFrmFromBase64 } from '../services/api';
import type { FrmData } from '../types/frm';

interface SaveAsModalProps {
  isOpen: boolean;
  onClose: () => void;
  frmData: FrmData | null;
  originalFileName?: string | null;
  onSuccess?: (message: string) => void;
  onError?: (message: string) => void;
}

export function SaveAsModal({ isOpen, onClose, frmData, originalFileName, onSuccess, onError }: SaveAsModalProps) {
  const [fileName, setFileName] = useState('');
  const [langth, setLangth] = useState('');
  const [langen, setLangen] = useState('');
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const prevOpenRef = useRef(false);

  // เซ็ตค่าเฉพาะตอนเปิด modal (ไม่ใส่ frmData ใน deps เพื่อไม่ให้ effect รันทุกครั้งที่ store อัปเดต → ป้องกัน Error #185)
  useEffect(() => {
    if (!isOpen) {
      prevOpenRef.current = false;
      return;
    }
    if (prevOpenRef.current) return;
    prevOpenRef.current = true;
    if (frmData) {
      const name = frmData.metadata?.name ?? '';
      const baseName = (originalFileName ?? '').replace(/\.FRM$/i, '') || 'form';
      setFileName(baseName);
      setLangth(name || baseName);
      setLangen(name || baseName);
      setComment('');
      setError('');
      setSuccess('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ตั้งใจไม่ใส่ frmData เพื่อป้องกัน update loop
  }, [isOpen, originalFileName]);

  const handleSaveAndDownload = async () => {
    if (!frmData) return;
    const name = fileName.trim();
    if (!name) {
      setError('กรุณากรอกชื่อไฟล์');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const result = await saveFrmViaApi(
        frmData,
        {
          fileName: name,
          langth: langth.trim() || name,
          langen: langen.trim() || name,
          comment: comment.trim(),
          originalFileName: originalFileName ?? undefined,
        },
        { returnContent: true }
      );
      if (!result.success) {
        const msg = (result as { message: string }).message;
        setError(msg);
        onError?.(msg);
        return;
      }
      const withContent = result as { content_base64: string; downloadFileName: string };
      const successMsg = withContent.content_base64
        ? 'บันทึกและดาวน์โหลดสำเร็จ'
        : 'บันทึกสำเร็จ';
      if (withContent.content_base64) {
        downloadFrmFromBase64(withContent.content_base64, withContent.downloadFileName);
      }
      setSuccess(successMsg);
      onSuccess?.(successMsg);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'เกิดข้อผิดพลาด';
      setError(msg);
      onError?.(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center transition-opacity duration-200 ${isOpen ? 'opacity-100 bg-black/50' : 'opacity-0 pointer-events-none bg-black/0'}`}
      onClick={onClose}
    >
      <div
        className={`bg-white rounded-lg shadow-xl w-full max-w-md mx-4 p-5 transition-all duration-200 ${isOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold text-gray-800 mb-4">บันทึกเป็น</h3>
        <div className="space-y-3 text-sm">
          <div>
            <label htmlFor="saveas-filename" className="block text-gray-600 mb-1">ชื่อไฟล์ (ไม่ต้องใส่ .FRM)</label>
            <input
              id="saveas-filename"
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2"
              placeholder="เช่น MyForm"
              aria-label="ชื่อไฟล์"
            />
          </div>
          <div>
            <label htmlFor="saveas-langth" className="block text-gray-600 mb-1">ชื่อภาษาไทย</label>
            <input
              id="saveas-langth"
              type="text"
              value={langth}
              onChange={(e) => setLangth(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2"
              aria-label="ชื่อภาษาไทย"
            />
          </div>
          <div>
            <label htmlFor="saveas-langen" className="block text-gray-600 mb-1">ชื่อภาษาอังกฤษ</label>
            <input
              id="saveas-langen"
              type="text"
              value={langen}
              onChange={(e) => setLangen(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2"
              aria-label="ชื่อภาษาอังกฤษ"
            />
          </div>
          <div>
            <label htmlFor="saveas-comment" className="block text-gray-600 mb-1">คอมเมนต์ (ไม่บังคับ)</label>
            <textarea
              id="saveas-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2"
              rows={2}
              aria-label="คอมเมนต์"
            />
          </div>
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        {success && <p className="mt-2 text-sm text-green-600">{success}</p>}
        <div className="flex gap-2 mt-5">
          <button
            type="button"
            onClick={handleSaveAndDownload}
            disabled={loading || !frmData}
            className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50 text-sm font-medium"
          >
            {loading ? 'กำลังบันทึก...' : 'บันทึกและดาวน์โหลด'}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 text-sm font-medium"
          >
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
