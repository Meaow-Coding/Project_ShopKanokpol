import React, { useState, useEffect, useCallback } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { OrderListSkeleton } from './Skeleton';

const OrderList = () => {
    const { props } = usePage();
    const printApiPrefix = props.print_api_prefix || 'p9x2k7m4q8w5e1r3t6y';
    const [search, setSearch] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedOrders, setExpandedOrders] = useState([]);
    const [pagination, setPagination] = useState({
        current_page: 1,
        last_page: 1,
        per_page: 10,
        total: 0,
    });
    const [printBillLoading, setPrintBillLoading] = useState(null);
    const [printDoneLoading, setPrintDoneLoading] = useState(null);
    const [printApiEnabled, setPrintApiEnabled] = useState(true);

    useEffect(() => {
        fetch(`/api/${printApiPrefix}/print/status`)
            .then((res) => res.json())
            .then((data) => setPrintApiEnabled(data.enabled === true))
            .catch(() => setPrintApiEnabled(false));
    }, [printApiPrefix]);

    const fetchOrders = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (search.trim()) params.append('search', search.trim());
            if (dateFrom) params.append('dateFrom', dateFrom);
            if (dateTo) params.append('dateTo', dateTo);
            params.append('page', page);

            const response = await fetch(`/api/orders?${params.toString()}`);
            const data = await response.json();
            setOrders(data.orders || []);
            setPagination(data.pagination || {
                current_page: 1,
                last_page: 1,
                per_page: 10,
                total: 0,
            });
        } catch (error) {
            console.error('Error fetching orders:', error);
            setOrders([]);
        } finally {
            setLoading(false);
        }
    }, [search, dateFrom, dateTo]);

    // Initial load and reload when filters change
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchOrders(1);
        }, 300);

        return () => clearTimeout(timeoutId);
    }, [fetchOrders]);

    const toggleOrderDetails = (orderId) => {
        const orderIdStr = String(orderId);
        if (expandedOrders.includes(orderIdStr)) {
            setExpandedOrders(expandedOrders.filter(id => id !== orderIdStr));
        } else {
            setExpandedOrders([...expandedOrders, orderIdStr]);
        }
    };

    const handlePageChange = (page) => {
        fetchOrders(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDeleteOrder = async (orderId) => {
        if (!confirm(`คุณแน่ใจหรือไม่ที่จะลบออเดอร์ #${orderId}?\n\nการกระทำนี้ไม่สามารถยกเลิกได้`)) {
            return;
        }

        try {
            const response = await fetch(`/api/orders/${orderId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || '',
                },
            });

            const data = await response.json();

            if (response.ok && data.success) {
                // Reload orders after deletion
                fetchOrders(pagination.current_page);
            } else {
                alert(data.error || 'เกิดข้อผิดพลาดในการลบออเดอร์');
            }
        } catch (error) {
            console.error('Error deleting order:', error);
            alert('เกิดข้อผิดพลาดในการเชื่อมต่อ');
        }
    };

    const handlePrintBill = async (orderId) => {
        setPrintBillLoading(orderId);
        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const response = await fetch(`/api/${printApiPrefix}/orders/${orderId}/print-bill`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({}),
            });
            const contentType = response.headers.get('content-type');
            const isJson = contentType && contentType.includes('application/json');
            const data = isJson ? await response.json() : { success: false, message: `Server ส่งกลับ: ${response.status}` };

            if (response.ok && data.success) {
                alert(`ส่งปริ้นบิลเรียบร้อย\nไฟล์: ${data.file}\nที่: storage/app/websocket-test/`);
                fetchOrders(pagination.current_page);
            } else {
                alert(data.message || 'ส่งปริ้นบิลไม่สำเร็จ');
            }
        } catch (error) {
            console.error('Print bill error:', error);
            alert('เกิดข้อผิดพลาดในการเชื่อมต่อ');
        } finally {
            setPrintBillLoading(null);
        }
    };

    const handlePrintDone = async (orderId) => {
        setPrintDoneLoading(orderId);
        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const response = await fetch(`/api/orders/${orderId}/print-done`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({}),
            });
            const contentType = response.headers.get('content-type');
            const isJson = contentType && contentType.includes('application/json');
            const data = isJson ? await response.json() : { success: false, message: `Server ส่งกลับ: ${response.status}` };

            if (response.ok && data.success) {
                fetchOrders(pagination.current_page);
            } else {
                alert(data.message || 'อัปเดตไม่สำเร็จ');
            }
        } catch (error) {
            console.error('Print done error:', error);
            alert('เกิดข้อผิดพลาดในการเชื่อมต่อ');
        } finally {
            setPrintDoneLoading(null);
        }
    };

    const getStatusBadgeClass = (orderStatus) => {
        switch (orderStatus) {
            case 2: return 'bg-amber-100 text-amber-800 border-amber-200';
            case 3: return 'bg-blue-100 text-blue-800 border-blue-200';
            case 4: return 'bg-green-100 text-green-800 border-green-200';
            default: return 'bg-gray-100 text-gray-700 border-gray-200';
        }
    };

    return (
        <div className="p-4 sm:p-6">
            <div className="max-w-5xl mx-auto space-y-4">
                <div className="flex justify-end">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 text-gray-700 rounded shadow-sm hover:bg-gray-50 transition text-xs sm:text-sm font-semibold"
                    >
                        <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            viewBox="0 0 24 24"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"></path>
                        </svg>
                        กลับไปหน้าเลือกสินค้า
                    </Link>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 space-y-3">
                    <div>
                        <label htmlFor="order-search" className="block text-sm font-medium text-gray-700 mb-2">
                            ค้นหารายการออเดอร์
                        </label>
                        <input
                            id="order-search"
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="ค้นหาด้วยรหัสออเดอร์ ชื่อลูกค้า หรือชื่อสินค้า..."
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                        <div>
                            <label htmlFor="date-from" className="block text-sm font-medium text-gray-700 mb-1">
                                วันที่เริ่มต้น
                            </label>
                            <input
                                id="date-from"
                                type="date"
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                            />
                        </div>
                        <div>
                            <label htmlFor="date-to" className="block text-sm font-medium text-gray-700 mb-1">
                                วันที่สิ้นสุด
                            </label>
                            <input
                                id="date-to"
                                type="date"
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                            />
                        </div>
                    </div>
                </div>

                {loading ? (
                    <OrderListSkeleton count={5} />
                ) : orders.length > 0 ? (
                    <>
                        <div className="space-y-3">
                            {orders.map((order) => {
                                const isExpanded = expandedOrders.includes(String(order.id));

                                return (
                                    <div key={order.id} className="bg-white rounded-lg border border-gray-200 shadow-sm p-3 sm:p-4">
                                        <div className="flex flex-wrap items-start gap-3 sm:gap-4">
                                            <div className="flex-1 min-w-[220px] space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-sm font-semibold text-gray-900">
                                                        รหัสออเดอร์: {order.id}
                                                    </span>
                                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${getStatusBadgeClass(order.order_status ?? 1)}`}>
                                                        {order.order_status_label ?? 'บันทึกแล้ว'}
                                                    </span>
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    บันทึกเมื่อ: {order.created_at}
                                                </div>
                                                <div className="text-xs text-gray-600">
                                                    ลูกค้า: <span className="font-medium text-gray-800">{order.customer_name || '-'}</span>
                                                </div>
                                            </div>
                                            <div className="text-sm text-gray-700 font-semibold">
                                                รายการทั้งหมด: {order.items_count} รายการ
                                            </div>
                                            <div className="text-sm text-gray-700 font-semibold">
                                                จำนวนรวม: {order.total_quantity}
                                            </div>
                                            <div className="ml-auto text-right">
                                                <div className="text-xs uppercase text-gray-500">ยอดรวมบิล</div>
                                                <div className="text-lg font-semibold text-emerald-600">
                                                    {order.total_amount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท
                                                </div>
                                            </div>
                                        </div>
                                        <div className="mt-3 flex flex-wrap justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => toggleOrderDetails(order.id)}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 border border-gray-300 text-gray-700 rounded hover:bg-gray-100 transition text-xs sm:text-sm font-semibold"
                                            >
                                                {isExpanded ? 'ซ่อนรายการ' : 'ดูรายละเอียด'}
                                                <svg
                                                    className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="1.5"
                                                    viewBox="0 0 24 24"
                                                    xmlns="http://www.w3.org/2000/svg"
                                                >
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6"></path>
                                                </svg>
                                            </button>
                                            <Link
                                                href={`/orders/${order.id}/edit`}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-600 text-white rounded hover:bg-amber-700 transition text-xs sm:text-sm font-semibold"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                                                </svg>
                                                แก้ไข
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => handlePrintBill(order.id)}
                                                disabled={printBillLoading === order.id || !printApiEnabled}
                                                title={!printApiEnabled ? 'ฟีเจอร์ส่งปริ้นบิลถูกปิดอยู่ เปิดได้ที่ Admin > จัดการ API' : ''}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-sky-600 text-white rounded hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed transition text-xs sm:text-sm font-semibold"
                                            >
                                                {printBillLoading === order.id ? 'กำลังส่ง...' : !printApiEnabled ? 'ปริ้นบิล (ปิดอยู่)' : 'ปริ้นบิล'}
                                            </button>
                                            {(order.order_status === 2 || order.order_status === 3) && (
                                                <button
                                                    type="button"
                                                    onClick={() => handlePrintDone(order.id)}
                                                    disabled={printDoneLoading === order.id}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition text-xs sm:text-sm font-semibold"
                                                >
                                                    {printDoneLoading === order.id ? 'กำลังอัปเดต...' : 'ปริ้นเสร็จแล้ว'}
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteOrder(order.id)}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-600 text-white rounded hover:bg-red-700 transition text-xs sm:text-sm font-semibold"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                                </svg>
                                                ลบ
                                            </button>
                                        </div>
                                        {isExpanded && (
                                            <div className="mt-3 border border-gray-200 rounded bg-gray-50">
                                                <div className="divide-y divide-gray-200">
                                                    {order.items.length > 0 ? (
                                                        order.items.map((item, index) => (
                                                            <div key={index} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm text-gray-700">
                                                                <div className="flex-1 min-w-[180px] font-medium text-gray-900">
                                                                    {index + 1}. {item.product_name}
                                                                </div>
                                                                <div className="text-xs sm:text-sm text-gray-600 whitespace-nowrap">
                                                                    {item.quantity} {item.unit} x {item.unit_price.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท
                                                                </div>
                                                                <div className="text-xs sm:text-sm font-semibold text-gray-800 whitespace-nowrap">
                                                                    รวม {item.line_total.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท
                                                                </div>
                                                                <span className={`inline-flex px-2 py-0.5 rounded text-xs border ${getStatusBadgeClass(item.status ?? 1)}`}>
                                                                    {item.status_label ?? 'บันทึกแล้ว'}
                                                                </span>
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <div className="px-3 py-2 text-sm text-gray-500">
                                                            ไม่มีรายการสินค้า
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {pagination.last_page > 1 && (
                            <div className="flex justify-center items-center gap-2 mt-4">
                                <button
                                    onClick={() => handlePageChange(pagination.current_page - 1)}
                                    disabled={pagination.current_page === 1}
                                    className="px-3 py-2 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                                >
                                    ก่อนหน้า
                                </button>
                                <span className="text-sm text-gray-700">
                                    หน้า {pagination.current_page} จาก {pagination.last_page}
                                </span>
                                <button
                                    onClick={() => handlePageChange(pagination.current_page + 1)}
                                    disabled={pagination.current_page === pagination.last_page}
                                    className="px-3 py-2 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                                >
                                    ถัดไป
                                </button>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 text-center text-sm text-gray-500">
                        ยังไม่มีรายการออเดอร์ที่บันทึกไว้
                    </div>
                )}
            </div>
        </div>
    );
};

export default OrderList;
