import React from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '../Layouts/AppLayout';
import ProductSelect from '../components/ProductSelect';

export default function ProductSelectPage() {
    const { props } = usePage();
    const { orderId, customerName, isEditMode } = props;

    return (
        <AppLayout title="เลือกสินค้า">
            <Head title="เลือกสินค้า" />
            
            <ProductSelect
                initialCustomerName={customerName || ''}
                initialOrderId={orderId || null}
                isEditMode={isEditMode || false}
            />
        </AppLayout>
    );
}
