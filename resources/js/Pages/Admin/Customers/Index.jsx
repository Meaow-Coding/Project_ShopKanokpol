import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { flushSync } from 'react-dom';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

const emptyForm = () => ({ code: '', name: '' });
const PER_PAGE = 100;

export default function CustomersIndex() {
    const [allCustomers, setAllCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm());
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(null);
    const [importLoading, setImportLoading] = useState(false);
    const [deleteAllLoading, setDeleteAllLoading] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [importFile, setImportFile] = useState(null);
    const [importDropActive, setImportDropActive] = useState(false);
    const [importError, setImportError] = useState('');
    const importInputRef = React.useRef(null);

    const [progressOpen, setProgressOpen] = useState(false);
    const [progressType, setProgressType] = useState('import');
    const [progressPercent, setProgressPercent] = useState(0);
    const [progressLabel, setProgressLabel] = useState('');
    const [progressFileName, setProgressFileName] = useState('');
    const [progressDone, setProgressDone] = useState(false);
    const [progressResult, setProgressResult] = useState(null);
    const progressIntervalRef = React.useRef(null);

    const [toast, setToast] = useState(null);
    const [toastExiting, setToastExiting] = useState(false);
    const toastTimeoutRef = React.useRef(null);

    const ALLOWED_EXTENSIONS = ['.xlsx', '.xls'];
    const MAX_FILE_SIZE = 50 * 1024 * 1024;

    const getCsrfToken = () =>
        document.querySelector('meta[name="csrf-token"]')?.content || '';

    const showToast = useCallback((message) => {
        if (toastTimeoutRef.current) {
            clearTimeout(toastTimeoutRef.current);
            toastTimeoutRef.current = null;
        }
        setToastExiting(false);
        setToast({ message });
        toastTimeoutRef.current = setTimeout(() => {
            setToastExiting(true);
            toastTimeoutRef.current = setTimeout(() => {
                setToast(null);
                setToastExiting(false);
                toastTimeoutRef.current = null;
            }, 400);
        }, 3000);
    }, []);

    useEffect(() => {
        return () => {
            if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        };
    }, []);

    const fetchAllCustomers = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/customers?all=1', {
                headers: { Accept: 'application/json' },
                credentials: 'same-origin',
            });
            const data = await res.json();
            setAllCustomers(data.customers || []);
        } catch (e) {
            console.error(e);
            setAllCustomers([]);
        } finally {
            setLoading(false);
        }
    }, []);

    const filteredCustomers = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return allCustomers;
        const keywords = q.split(/\s+/).filter(Boolean);
        return allCustomers.filter((c) => {
            const code = (c.code || '').toLowerCase();
            const name = (c.name || '').toLowerCase();
            return keywords.every((kw) => code.includes(kw) || name.includes(kw));
        });
    }, [allCustomers, search]);

    const pagination = useMemo(() => {
        const total = filteredCustomers.length;
        const last_page = Math.max(1, Math.ceil(total / PER_PAGE));
        const current_page = Math.min(Math.max(1, page), last_page);
        return { total, current_page, last_page, per_page: PER_PAGE };
    }, [filteredCustomers.length, page]);

    const paginatedCustomers = useMemo(() => {
        const start = (pagination.current_page - 1) * PER_PAGE;
        return filteredCustomers.slice(start, start + PER_PAGE);
    }, [filteredCustomers, pagination.current_page]);

    useEffect(() => {
        fetchAllCustomers();
    }, [fetchAllCustomers]);

    useEffect(() => {
        if (search.trim()) setPage(1);
    }, [search]);

    useEffect(() => {
        if (pagination.last_page > 0 && page > pagination.last_page) {
            setPage(pagination.last_page);
        }
    }, [pagination.last_page, page]);

    const openAdd = () => {
        setEditingId(null);
        setForm(emptyForm());
        setFormErrors({});
        setShowModal(true);
    };

    const openEdit = (c) => {
        setEditingId(c.id);
        setForm({ code: c.code, name: c.name });
        setFormErrors({});
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingId(null);
        setForm(emptyForm());
        setFormErrors({});
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormErrors({});
        setSubmitLoading(true);
        try {
            const url = editingId ? `/api/customers/${editingId}` : '/api/customers';
            const method = editingId ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify(form),
                credentials: 'same-origin',
            });
            const data = await res.json();
            if (res.ok && data.success) {
                closeModal();
                fetchAllCustomers();
                showToast(data.message || 'เพิ่มลูกค้าเรียบร้อย');
            } else {
                setFormErrors(data.errors || {});
                if (data.message) alert(data.message);
            }
        } catch (err) {
            console.error(err);
            alert('เกิดข้อผิดพลาดในการเชื่อมต่อ');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDelete = async (id) => {
        setDeleteLoading(id);
        try {
            const res = await fetch(`/api/customers/${id}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                credentials: 'same-origin',
            });
            const data = await res.json();
            if (res.ok && data.success) {
                fetchAllCustomers();
                showToast('ลบลูกค้าเรียบร้อย');
            } else {
                alert(data.message || 'ลบไม่สำเร็จ');
            }
        } catch (err) {
            console.error(err);
            alert('เกิดข้อผิดพลาดในการเชื่อมต่อ');
        } finally {
            setDeleteLoading(null);
        }
    };

    const validateImportFile = (file) => {
        if (!file) return 'กรุณาเลือกไฟล์';
        const ext = '.' + (file.name.split('.').pop() || '').toLowerCase();
        if (!ALLOWED_EXTENSIONS.includes(ext)) return 'รับเฉพาะไฟล์ .xlsx หรือ .xls เท่านั้น';
        if (file.size > MAX_FILE_SIZE) return 'ขนาดไฟล์ไม่เกิน 50 MB';
        if (file.size === 0) return 'ไฟล์ว่างเปล่า';
        return null;
    };

    const closeProgressOverlay = useCallback(() => {
        if (progressIntervalRef.current) {
            clearInterval(progressIntervalRef.current);
            progressIntervalRef.current = null;
        }
        setProgressOpen(false);
        setProgressPercent(0);
        setProgressLabel('');
        setProgressFileName('');
        setProgressDone(false);
        setProgressResult(null);
    }, []);

    const startProgressSimulation = (maxPercent = 85) => {
        if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = setInterval(() => {
            setProgressPercent((p) => {
                const next = Math.min(p + 6, maxPercent);
                if (next >= maxPercent && progressIntervalRef.current) {
                    clearInterval(progressIntervalRef.current);
                    progressIntervalRef.current = null;
                }
                return next;
            });
        }, 220);
    };

    const doImport = async (file) => {
        if (!file) return;
        const err = validateImportFile(file);
        if (err) {
            setImportError(err);
            return;
        }
        setImportError('');
        setImportLoading(true);
        setProgressOpen(true);
        setProgressType('import');
        setProgressPercent(0);
        setProgressLabel('กำลังอัปโหลดไฟล์...');
        setProgressFileName(file.name);
        setProgressDone(false);
        setProgressResult(null);
        setShowImportModal(false);
        setImportFile(null);
        if (importInputRef.current) importInputRef.current.value = '';
        startProgressSimulation(85);
        setTimeout(() => setProgressLabel('กำลังประมวลผล...'), 800);
        const fd = new FormData();
        fd.append('file', file);
        await new Promise((r) => setTimeout(r, 50));
        try {
            const res = await fetch('/api/customers/import', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: fd,
                credentials: 'same-origin',
            });
            const data = await res.json();
            if (progressIntervalRef.current) {
                clearInterval(progressIntervalRef.current);
                progressIntervalRef.current = null;
            }
            setProgressPercent(100);
            setProgressLabel('เสร็จสิ้น');
            setProgressResult(data);
            if (res.ok && data.success) {
                fetchAllCustomers();
                showToast(data.message);
            }
            await new Promise((r) => setTimeout(r, 450));
            setProgressDone(true);
        } catch (err) {
            console.error(err);
            if (progressIntervalRef.current) {
                clearInterval(progressIntervalRef.current);
                progressIntervalRef.current = null;
            }
            setProgressPercent(100);
            setProgressLabel('เกิดข้อผิดพลาด');
            setProgressResult({ success: false, message: 'เกิดข้อผิดพลาดในการเชื่อมต่อ' });
            await new Promise((r) => setTimeout(r, 300));
            setProgressDone(true);
        } finally {
            setImportLoading(false);
        }
    };

    const handleDeleteAll = async () => {
        if (!confirm('ต้องการลบลูกค้าทั้งหมดที่ยังไม่มีออเดอร์ใช่หรือไม่?\n\nลูกค้าที่มีออเดอร์แล้วจะไม่ถูกลบ')) return;
        setDeleteAllLoading(true);
        // บังคับให้ React อัปเดต DOM ของ overlay + การ์ด progress ทันที ก่อนรอ paint
        flushSync(() => {
            setProgressOpen(true);
            setProgressType('deleteAll');
            setProgressPercent(0);
            setProgressLabel('กำลังล้างข้อมูล...');
            setProgressFileName('');
            setProgressDone(false);
            setProgressResult(null);
        });
        startProgressSimulation(85);
        // รอให้เบราว์เซอร์วาด overlay + หน้าต่าง progress ก่อน แล้วค่อยเรียก API
        await new Promise((resolve) => {
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    resolve();
                });
            });
        });
        try {
            const res = await fetch('/api/customers/delete-all', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({}),
                credentials: 'same-origin',
            });
            const data = await res.json();
            if (progressIntervalRef.current) {
                clearInterval(progressIntervalRef.current);
                progressIntervalRef.current = null;
            }
            setProgressPercent(100);
            setProgressLabel('เสร็จสิ้น');
            setProgressResult(data);
            if (res.ok && data.success) {
                fetchAllCustomers();
                showToast(data.message);
            }
            await new Promise((r) => setTimeout(r, 450));
            setProgressDone(true);
        } catch (err) {
            console.error(err);
            if (progressIntervalRef.current) {
                clearInterval(progressIntervalRef.current);
                progressIntervalRef.current = null;
            }
            setProgressPercent(100);
            setProgressLabel('เกิดข้อผิดพลาด');
            setProgressResult({ success: false, message: 'เกิดข้อผิดพลาดในการเชื่อมต่อ' });
            await new Promise((r) => setTimeout(r, 300));
            setProgressDone(true);
        } finally {
            setDeleteAllLoading(false);
        }
    };

    const closeImportModal = () => {
        setShowImportModal(false);
        setImportFile(null);
        setImportError('');
        setImportDropActive(false);
        if (importInputRef.current) importInputRef.current.value = '';
    };

    const onImportDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setImportDropActive(false);
        const file = e.dataTransfer?.files?.[0];
        if (!file) return;
        const err = validateImportFile(file);
        if (err) {
            setImportError(err);
            setImportFile(null);
        } else {
            setImportError('');
            setImportFile(file);
        }
    };

    const onImportDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setImportDropActive(true);
    };

    const onImportDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setImportDropActive(false);
    };

    const onImportFileSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const err = validateImportFile(file);
        if (err) {
            setImportError(err);
            setImportFile(null);
        } else {
            setImportError('');
            setImportFile(file);
        }
        e.target.value = '';
    };

    const handleImportSubmit = () => {
        if (!importFile) {
            setImportError('กรุณาเลือกหรือลากไฟล์มาวาง');
            return;
        }
        doImport(importFile);
    };

    const openImportModal = () => {
        setShowImportModal(true);
        setImportFile(null);
        setImportError('');
        setImportDropActive(false);
    };

    return (
        <AppLayout title="ลูกค้า">
            <Head title="รายชื่อลูกค้า" />

            {toast && (
                <div
                    className={`fixed left-4 top-24 z-[70] max-w-sm rounded-xl bg-white px-4 py-3 shadow-lg ring-1 ring-black/5 transition-opacity duration-300 ${
                        toastExiting ? 'opacity-0' : 'opacity-100'
                    }`}
                    role="status"
                    aria-live="polite"
                >
                    <p className="text-sm font-medium text-gray-800">{toast.message}</p>
                </div>
            )}

            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-yellow-50 py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto">
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">รายชื่อลูกค้า</h1>
                            <p className="mt-1 text-sm text-gray-500">
                                ค้นหาแบบแยกคำ/สลับที่ได้, เพิ่ม/ลบ/แก้ไข, import .xlsx, ลบทั้งหมด (ลูกค้าที่มีออเดอร์แล้วลบไม่ได้)
                            </p>
                        </div>
                        <Link
                            href="/admin/dashboard"
                            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg shadow-sm hover:bg-gray-50 transition text-sm font-medium"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7 7-7m7 7l-7-7 7 7" />
                            </svg>
                            กลับ Dashboard
                        </Link>
                    </div>

                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-6 space-y-4">
                        <div className="flex flex-wrap items-center gap-3">
                            <input
                                type="text"
                                placeholder="ค้นหา (รหัส, ชื่อ) — แยกคำ สลับที่ได้"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="flex-1 min-w-[200px] px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                            />
                            <button
                                type="button"
                                onClick={openAdd}
                                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-sm font-medium"
                            >
                                เพิ่มลูกค้า
                            </button>
                            <button
                                type="button"
                                onClick={openImportModal}
                                disabled={importLoading}
                                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition text-sm font-medium disabled:opacity-50"
                            >
                                {importLoading ? 'กำลัง Import...' : 'Import .xlsx'}
                            </button>
                            <button
                                type="button"
                                onClick={handleDeleteAll}
                                disabled={deleteAllLoading}
                                className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm font-medium disabled:opacity-50"
                            >
                                {deleteAllLoading ? 'กำลังลบ...' : 'ลบทั้งหมด'}
                            </button>
                        </div>

                        <div className="overflow-x-auto">
                            {loading ? (
                                <table className="min-w-full divide-y divide-gray-200 text-sm">
                                    <thead>
                                        <tr>
                                            <th className="px-3 py-2 text-left font-semibold text-gray-700">รหัส (id)</th>
                                            <th className="px-3 py-2 text-left font-semibold text-gray-700">ชื่อ</th>
                                            <th className="px-3 py-2 text-right font-semibold text-gray-700">การดำเนินการ</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {Array.from({ length: 10 }).map((_, i) => (
                                            <tr key={i} className="animate-pulse">
                                                <td className="px-3 py-2">
                                                    <div className="h-5 bg-gray-200 rounded w-20" />
                                                </td>
                                                <td className="px-3 py-2">
                                                    <div className="h-5 bg-gray-200 rounded w-40" />
                                                </td>
                                                <td className="px-3 py-2 text-right">
                                                    <div className="h-5 bg-gray-200 rounded w-24 ml-auto" />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : filteredCustomers.length === 0 ? (
                                <div className="py-12 text-center text-gray-500">
                                    {search.trim() ? 'ไม่พบรายการที่ตรงกับคำค้น' : 'ไม่มีรายชื่อลูกค้า'}
                                </div>
                            ) : (
                                <>
                                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                                        <thead>
                                            <tr>
                                                <th className="px-3 py-2 text-left font-semibold text-gray-700">รหัส (id)</th>
                                                <th className="px-3 py-2 text-left font-semibold text-gray-700">ชื่อ</th>
                                                <th className="px-3 py-2 text-right font-semibold text-gray-700">การดำเนินการ</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {paginatedCustomers.map((c) => (
                                                <tr key={c.id} className="hover:bg-gray-50">
                                                    <td className="px-3 py-2 font-medium text-gray-900">{c.code}</td>
                                                    <td className="px-3 py-2 text-gray-700">{c.name}</td>
                                                    <td className="px-3 py-2 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEdit(c)}
                                                            className="text-amber-600 hover:text-amber-700 font-medium mr-2"
                                                        >
                                                            แก้ไข
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(c.id)}
                                                            disabled={deleteLoading === c.id}
                                                            className="text-red-600 hover:text-red-700 font-medium disabled:opacity-50"
                                                        >
                                                            {deleteLoading === c.id ? 'กำลังลบ...' : 'ลบ'}
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {pagination.last_page > 1 && (
                                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-4">
                                            <p className="text-sm text-gray-600">
                                                แสดง {(pagination.current_page - 1) * pagination.per_page + 1}–{Math.min(pagination.current_page * pagination.per_page, pagination.total)} จาก {pagination.total} รายการ
                                            </p>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                                    disabled={pagination.current_page <= 1 || loading}
                                                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    ก่อนหน้า
                                                </button>
                                                <span className="text-sm text-gray-600 px-2">
                                                    หน้า {pagination.current_page} จาก {pagination.last_page}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setPage((p) => Math.min(pagination.last_page, p + 1))}
                                                    disabled={pagination.current_page >= pagination.last_page || loading}
                                                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    ถัดไป
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {progressOpen && (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4"
                    onClick={closeProgressOverlay}
                    role="presentation"
                >
                    <div
                        className="relative z-10 bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform-gpu"
                        style={{ willChange: 'transform' }}
                        onClick={(e) => e.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                    >
                        <div className="px-6 pt-6 pb-4">
                            <div className="flex items-center gap-3 mb-4">
                                {progressDone ? (
                                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                                        <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                    </div>
                                ) : (
                                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center animate-spin">
                                        <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                        </svg>
                                    </div>
                                )}
                                <div className="min-w-0 flex-1">
                                    <h3 className="text-lg font-semibold text-gray-900">
                                        {progressType === 'import' ? 'กำลังนำเข้า' : 'กำลังล้างข้อมูล'}
                                    </h3>
                                    {progressFileName && (
                                        <p className="text-sm text-gray-500 truncate mt-0.5" title={progressFileName}>{progressFileName}</p>
                                    )}
                                </div>
                            </div>
                            {!progressDone && (
                                <div className="space-y-2">
                                    <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-indigo-600 rounded-full transition-all duration-300 ease-out"
                                            style={{ width: `${Math.max(progressPercent, 8)}%` }}
                                        />
                                    </div>
                                    <p className="text-sm text-gray-600">{progressLabel}</p>
                                </div>
                            )}
                            {progressDone && progressResult && (
                                <div className="space-y-3">
                                    <p className={`text-sm ${progressResult.success ? 'text-green-700' : 'text-red-700'}`}>
                                        {progressResult.message}
                                    </p>
                                    {progressResult.success && progressType === 'import' && progressResult.errors?.length > 0 && (
                                        <ul className="text-xs text-amber-700 list-disc list-inside max-h-20 overflow-y-auto">
                                            {progressResult.errors.slice(0, 5).map((e, i) => <li key={i}>{e}</li>)}
                                        </ul>
                                    )}
                                    {progressResult.success && progressType === 'deleteAll' && progressResult.skipped_names?.length > 0 && (
                                        <ul className="text-xs text-gray-600 list-disc list-inside max-h-20 overflow-y-auto">
                                            {progressResult.skipped_names.slice(0, 5).map((n, i) => <li key={i}>{n}</li>)}
                                        </ul>
                                    )}
                                </div>
                            )}
                        </div>
                        {progressDone && (
                            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
                                <button
                                    type="button"
                                    onClick={closeProgressOverlay}
                                    className="w-full px-4 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition"
                                >
                                    ปิด
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {showImportModal && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
                        <div
                            role="button"
                            tabIndex={0}
                            aria-label="ปิด"
                            className="fixed inset-0 z-0 bg-black/50 transition-opacity cursor-pointer"
                            onClick={closeImportModal}
                            onKeyDown={(e) => e.key === 'Escape' && closeImportModal()}
                        />
                        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                        <div className="relative z-10 inline-block align-bottom bg-white rounded-xl shadow-xl text-left overflow-hidden sm:my-8 sm:align-middle sm:max-w-md w-full">
                            <div className="px-6 py-4 border-b border-gray-200">
                                <h3 className="text-lg font-semibold text-gray-900">นำเข้ารายชื่อลูกค้า (.xlsx / .xls)</h3>
                            </div>
                            <div className="px-6 py-4 space-y-4">
                                <p className="text-sm text-gray-600">
                                    <strong>เงื่อนไข:</strong> รับเฉพาะไฟล์ .xlsx หรือ .xls ขนาดไม่เกิน 50 MB แถวแรกเป็นหัวคอลัมน์ (รหัส, ชื่อ)
                                </p>
                                <div
                                    onDrop={onImportDrop}
                                    onDragOver={onImportDragOver}
                                    onDragLeave={onImportDragLeave}
                                    className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                                        importDropActive ? 'border-emerald-500 bg-emerald-50' : 'border-gray-300 bg-gray-50 hover:border-gray-400 hover:bg-gray-100'
                                    }`}
                                >
                                    <input
                                        ref={importInputRef}
                                        type="file"
                                        accept=".xlsx,.xls"
                                        onChange={onImportFileSelect}
                                        className="hidden"
                                    />
                                    <p className="text-sm text-gray-600 mb-2">ลากไฟล์มาวางที่นี่ หรือ</p>
                                    <button
                                        type="button"
                                        onClick={() => importInputRef.current?.click()}
                                        className="px-4 py-2 bg-emerald-100 text-emerald-800 rounded-lg hover:bg-emerald-200 text-sm font-medium"
                                    >
                                        เลือกไฟล์
                                    </button>
                                    {importFile && (
                                        <p className="mt-3 text-sm font-medium text-emerald-700 truncate max-w-full" title={importFile.name}>
                                            {importFile.name}
                                        </p>
                                    )}
                                </div>
                                {importError && (
                                    <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{importError}</p>
                                )}
                            </div>
                            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-2">
                                <button type="button" onClick={closeImportModal} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium">
                                    ยกเลิก
                                </button>
                                <button
                                    type="button"
                                    onClick={handleImportSubmit}
                                    disabled={!importFile || importLoading}
                                    className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {importLoading ? 'กำลังนำเข้า...' : 'นำเข้า'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showModal && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
                        <div
                            role="button"
                            tabIndex={0}
                            aria-label="ปิด"
                            className="fixed inset-0 z-0 bg-black/50 transition-opacity cursor-pointer"
                            onClick={closeModal}
                            onKeyDown={(e) => e.key === 'Escape' && closeModal()}
                        />
                        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                        <div className="relative z-10 inline-block align-bottom bg-white rounded-xl shadow-xl text-left overflow-hidden sm:my-8 sm:align-middle sm:max-w-lg w-full">
                            <form onSubmit={handleSubmit}>
                                <div className="px-6 py-4 border-b border-gray-200">
                                    <h3 className="text-lg font-semibold text-gray-900">{editingId ? 'แก้ไขลูกค้า' : 'เพิ่มลูกค้า'}</h3>
                                </div>
                                <div className="px-6 py-4 space-y-3">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">รหัส (id) *</label>
                                        <input
                                            type="text"
                                            value={form.code}
                                            onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                                            required
                                        />
                                        {formErrors.code && <p className="mt-1 text-xs text-red-600">{formErrors.code[0]}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อ *</label>
                                        <input
                                            type="text"
                                            value={form.name}
                                            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                                            required
                                        />
                                        {formErrors.name && <p className="mt-1 text-xs text-red-600">{formErrors.name[0]}</p>}
                                    </div>
                                </div>
                                <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-2">
                                    <button type="button" onClick={closeModal} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium">
                                        ยกเลิก
                                    </button>
                                    <button type="submit" disabled={submitLoading} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium disabled:opacity-50">
                                        {submitLoading ? 'กำลังบันทึก...' : 'บันทึก'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
