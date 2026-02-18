import React, { useState } from 'react';

interface CopyCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  code: string;
}

export function CopyCodeModal({ isOpen, onClose, title, code }: CopyCodeModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center transition-opacity duration-200 ${isOpen ? 'opacity-100 bg-black/50' : 'opacity-0 pointer-events-none bg-black/0'}`}
      onClick={onClose}
    >
      <div
        className={`bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[80vh] flex flex-col transition-all duration-200 ${isOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1"
            aria-label="ปิด"
          >
            ✕
          </button>
        </div>
        <div className="p-4 flex-1 min-h-0 overflow-hidden">
          <textarea
            readOnly
            value={code}
            className="w-full h-64 p-3 border border-gray-300 rounded text-sm font-mono bg-gray-50 resize-none"
            spellCheck={false}
            aria-label="FRM code"
          />
          {copied && (
            <p className="mt-2 text-sm text-green-600">คัดลอกลงคลิปบอร์ดแล้ว</p>
          )}
        </div>
        <div className="px-4 py-3 border-t flex gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 text-sm font-medium"
          >
            {copied ? 'คัดลอกแล้ว' : 'คัดลอก'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 text-sm font-medium"
          >
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
