import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

export default function ApiManagement({ apis = [], clients = [], jobs = [] }) {
    const [togglingApi, setTogglingApi] = useState(null);
    const [togglingClient, setTogglingClient] = useState(null);

    const handleToggleApi = (id) => {
        setTogglingApi(id);
        router.post('/admin/api-management/toggle-api', { id }, {
            preserveScroll: true,
            onFinish: () => setTogglingApi(null),
        });
    };

    const handleToggleClient = (id) => {
        setTogglingClient(id);
        router.post('/admin/api-management/toggle-client', { id }, {
            preserveScroll: true,
            onFinish: () => setTogglingClient(null),
        });
    };

    const formatDate = (d) => {
        if (!d) return '-';
        const dt = typeof d === 'string' ? new Date(d) : d;
        return dt.toLocaleString('th-TH');
    };

    return (
        <AppLayout title="จัดการ API">
            <Head title="จัดการ API" />
            <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h1 className="text-2xl font-bold text-gray-900 mb-6">จัดการ API และปลายทาง</h1>

                    {/* API ในระบบ */}
                    <section className="bg-white rounded-lg shadow p-6 mb-8">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4">API ในระบบ</h2>
                        <p className="text-sm text-gray-500 mb-4">ปิด API แล้ว ปุ่มส่งปริ้นที่หน้าออเดอร์จะไม่สามารถกดได้</p>
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead>
                                    <tr>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Key</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ชื่อ</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">สถานะ</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ดำเนินการ</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {apis.map((api) => (
                                        <tr key={api.id}>
                                            <td className="px-4 py-3 text-sm font-mono text-gray-700">{api.key}</td>
                                            <td className="px-4 py-3 text-sm text-gray-800">{api.name}</td>
                                            <td className="px-4 py-3">
                                                <span className={`inline-flex px-2 py-1 text-xs rounded ${api.is_enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                                                    {api.is_enabled ? 'เปิด' : 'ปิด'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleApi(api.id)}
                                                    disabled={togglingApi === api.id}
                                                    className={`px-3 py-1.5 text-sm rounded font-medium ${api.is_enabled ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-green-100 text-green-700 hover:bg-green-200'} disabled:opacity-50`}
                                                >
                                                    {togglingApi === api.id ? '...' : api.is_enabled ? 'ปิด' : 'เปิด'}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* ปลายทาง (เครื่องที่เชื่อมต่อ) */}
                    <section className="bg-white rounded-lg shadow p-6 mb-8">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4">ปลายทาง (เครื่องที่เชื่อมต่อ)</h2>
                        <p className="text-sm text-gray-500 mb-4">เมื่อปิดจากเว็บ จะไม่ส่งข้อมูลใดๆ ผ่าน API ไปยังเครื่องนั้น การเชื่อมต่อครั้งแรกจะเปิดอัตโนมัติ</p>
                        {clients.length === 0 ? (
                            <p className="text-sm text-gray-500">ยังไม่มีเครื่องเชื่อมต่อ (เมื่อมีเครื่องเรียก API ดึงงานจะแสดงที่นี่)</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead>
                                        <tr>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ชื่อเครื่อง</th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">รหัส</th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">สถานะ</th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">เชื่อมต่อครั้งแรก</th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ดำเนินการ</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {clients.map((c) => (
                                            <tr key={c.id}>
                                                <td className="px-4 py-3 text-sm text-gray-800">{c.name}</td>
                                                <td className="px-4 py-3 text-sm font-mono text-gray-600">{c.client_identifier}</td>
                                                <td className="px-4 py-3">
                                                    <span className={`inline-flex px-2 py-1 text-xs rounded ${c.is_allowed ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                                                        {c.is_allowed ? 'เปิด' : 'ปิด'}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{formatDate(c.first_connected_at)}</td>
                                                <td className="px-4 py-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleClient(c.id)}
                                                        disabled={togglingClient === c.id}
                                                        className={`px-3 py-1.5 text-sm rounded font-medium ${c.is_allowed ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-green-100 text-green-700 hover:bg-green-200'} disabled:opacity-50`}
                                                    >
                                                        {togglingClient === c.id ? '...' : c.is_allowed ? 'ปิด' : 'เปิด'}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    {/* งานที่ส่งมา */}
                    <section className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4">งานที่ส่งมา</h2>
                        <p className="text-sm text-gray-500 mb-4">แสดง ID ชื่อ ประเภทบิล ยอดรวม สถานะ (ดึงแล้ว/รอดึง) — สามารถดึงซ้ำได้</p>
                        {jobs.length === 0 ? (
                            <p className="text-sm text-gray-500">ยังไม่มีงาน</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead>
                                        <tr>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ออเดอร์</th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ชื่อลูกค้า</th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ประเภทบิล</th>
                                            <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">ยอดรวม</th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">สถานะ</th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ดึงเมื่อ</th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">สร้างเมื่อ</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {jobs.map((j) => (
                                            <tr key={j.id}>
                                                <td className="px-4 py-3 text-sm font-mono text-gray-700">{j.id}</td>
                                                <td className="px-4 py-3 text-sm text-gray-800">{j.order_id}</td>
                                                <td className="px-4 py-3 text-sm text-gray-800">{j.customer_name || '-'}</td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{j.bill_type}</td>
                                                <td className="px-4 py-3 text-sm text-right text-gray-800">{Number(j.total_amount).toLocaleString('th-TH')}</td>
                                                <td className="px-4 py-3">
                                                    <span className={`inline-flex px-2 py-1 text-xs rounded ${j.status === 'pulled' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}`}>
                                                        {j.status === 'pulled' ? 'ดึงแล้ว' : 'รอดึง'}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{formatDate(j.pulled_at)}</td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{formatDate(j.created_at)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
