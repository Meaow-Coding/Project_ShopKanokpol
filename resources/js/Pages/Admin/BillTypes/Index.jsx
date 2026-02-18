import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

export default function BillTypesIndex({ billTypes = [], nextBillTypeCode = 'B01' }) {
    const { flash } = usePage().props;
    const [showAdd, setShowAdd] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ code: '', name: '', sort_order: 0 });

    const openAdd = () => {
        setForm({ code: '', name: '', sort_order: billTypes.length });
        setEditing(null);
        setShowAdd(true);
    };
    const openEdit = (row) => {
        setForm({ code: row.code, name: row.name, sort_order: row.sort_order ?? 0 });
        setEditing(row);
        setShowAdd(false);
    };
    const closeModal = () => {
        setShowAdd(false);
        setEditing(null);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const payload = {
            ...form,
            code: editing ? form.code : ((form.code || '').trim() || nextBillTypeCode),
        };
        if (editing) {
            router.put(`/admin/bill-types/${editing.id}`, payload, {
                preserveScroll: true,
                onSuccess: () => closeModal(),
            });
        } else {
            router.post('/admin/bill-types', payload, {
                preserveScroll: true,
                onSuccess: () => closeModal(),
            });
        }
    };

    const handleDelete = (id) => {
        if (!confirm('ต้องการลบประเภทบิลนี้หรือไม่?')) return;
        router.delete(`/admin/bill-types/${id}`, { preserveScroll: true });
    };

    return (
        <AppLayout title="จัดการประเภทบิล">
            <Head title="จัดการประเภทบิล" />
            <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-4xl mx-auto">
                    <div className="flex items-center justify-between mb-6">
                        <h1 className="text-2xl font-bold text-gray-900">จัดการประเภทบิล</h1>
                        <Link href="/admin/dashboard" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
                            ← กลับ Dashboard
                        </Link>
                    </div>

                    {flash?.success && (
                        <div className="mb-4 p-3 bg-green-100 text-green-800 rounded text-sm">{flash.success}</div>
                    )}
                    {flash?.error && (
                        <div className="mb-4 p-3 bg-red-100 text-red-800 rounded text-sm">{flash.error}</div>
                    )}

                    <div className="mb-4 flex justify-end">
                        <button
                            type="button"
                            onClick={openAdd}
                            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 text-sm font-medium"
                        >
                            + เพิ่มประเภทบิล
                        </button>
                    </div>

                    <section className="bg-white rounded-lg shadow overflow-hidden">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">รหัส</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ชื่อ</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">เรียง</th>
                                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">ดำเนินการ</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {billTypes.map((row) => (
                                    <tr key={row.id}>
                                        <td className="px-4 py-3 text-sm font-mono text-gray-800">{row.code}</td>
                                        <td className="px-4 py-3 text-sm text-gray-800">{row.name}</td>
                                        <td className="px-4 py-3 text-sm text-gray-600">{row.sort_order}</td>
                                        <td className="px-4 py-3 text-right">
                                            <button
                                                type="button"
                                                onClick={() => openEdit(row)}
                                                className="text-indigo-600 hover:text-indigo-800 text-sm font-medium mr-3"
                                            >
                                                แก้ไข
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(row.id)}
                                                className="text-red-600 hover:text-red-800 text-sm font-medium"
                                            >
                                                ลบ
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {billTypes.length === 0 && (
                            <p className="p-6 text-center text-gray-500">ยังไม่มีประเภทบิล</p>
                        )}
                    </section>
                </div>
            </div>

            {/* Modal เพิ่ม/แก้ไข */}
            {(showAdd || editing) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">
                            {editing ? 'แก้ไขประเภทบิล' : 'เพิ่มประเภทบิล'}
                        </h3>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">รหัสประเภทบิล (รันอัตโนมัติ แก้ได้)</label>
                                <input
                                    type="text"
                                    value={form.code}
                                    onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                                    className="w-full border border-gray-300 rounded px-3 py-2"
                                    placeholder={editing ? 'รหัส เช่น B01' : nextBillTypeCode}
                                    required={!!editing}
                                    maxLength={20}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อ</label>
                                <input
                                    type="text"
                                    value={form.name}
                                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                                    className="w-full border border-gray-300 rounded px-3 py-2"
                                    placeholder="บิลเครดิต"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">ลำดับการแสดง</label>
                                <input
                                    type="number"
                                    min={0}
                                    value={form.sort_order}
                                    onChange={(e) => setForm((f) => ({ ...f, sort_order: parseInt(e.target.value, 10) || 0 }))}
                                    className="w-full border border-gray-300 rounded px-3 py-2"
                                />
                            </div>
                            <div className="flex gap-2 justify-end pt-2">
                                <button type="button" onClick={closeModal} className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50">
                                    ยกเลิก
                                </button>
                                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700">
                                    {editing ? 'บันทึก' : 'เพิ่ม'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
