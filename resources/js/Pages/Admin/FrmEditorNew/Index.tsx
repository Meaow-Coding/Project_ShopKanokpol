import React, { useState, useCallback, useEffect } from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { useEditorStore } from './store/editorStore';
import { Toolbar } from './components/Toolbar';
import { Canvas } from './components/Canvas';
import { FileDropzone } from './components/FileDropzone';
import { PropertiesPanel } from './components/PropertiesPanel';
import { SaveAsModal } from './components/SaveAsModal';
import { Toast, type ToastType } from './components/Toast';

type ToastState = { type: ToastType; message: string } | null;

export default function FrmEditorNewPage() {
  const frmData = useEditorStore((s) => s.frmData);
  const fileName = useEditorStore((s) => s.fileName);
  const [showSaveAsModal, setShowSaveAsModal] = useState(false);
  const [toast, setToast] = useState(null as ToastState | null);
  // เลื่อน mount ของ editor ออกไปหลัง paint แรก เพื่อป้องกัน Error #185 (update loop ตั้งแต่โหลดหน้า)
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const dismissToast = useCallback(() => setToast(null), []);

  return (
    <AppLayout title="FRM Editor (ใหม่)">
      <Head title="FRM Editor (ใหม่)" />
      <div className="flex flex-col h-[calc(100vh-4rem)] bg-white relative">
        {mounted ? (
          <>
            <Toolbar onOpenSaveAs={() => setShowSaveAsModal(true)} />
            <main className="flex-1 min-h-0 overflow-hidden relative">
              {frmData ? <Canvas /> : <FileDropzone />}
            </main>
            <PropertiesPanel />
          </>
        ) : (
          <main className="flex-1 min-h-0 flex items-center justify-center bg-gray-50">
            <p className="text-gray-500">กำลังโหลด...</p>
          </main>
        )}
      </div>
      {mounted && (
        <SaveAsModal
          isOpen={showSaveAsModal}
          onClose={() => setShowSaveAsModal(false)}
          frmData={frmData}
          originalFileName={fileName}
          onSuccess={(msg) => setToast({ type: 'success', message: msg })}
          onError={(msg) => setToast({ type: 'error', message: msg })}
        />
      )}
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onDismiss={dismissToast}
        />
      )}
    </AppLayout>
  );
}
