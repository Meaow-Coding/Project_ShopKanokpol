import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import OrderList from '../../components/OrderList';

export default function OrdersIndex() {
    const { props } = usePage();
    const { flash } = props;

    return (
        <AppLayout title="รายการออเดอร์">
            <Head title="รายการออเดอร์ที่บันทึก" />
            {flash?.success && (
                <div className="max-w-5xl mx-auto mt-4">
                    <div className="rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                        {flash.success}
                    </div>
                </div>
            )}
            <OrderList />
        </AppLayout>
    );
}
