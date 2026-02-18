import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { updateProductInCache } from '../../utils/productsCache';

export default function ProductsEdit({ product }) {
    const { errors } = usePage().props;
    const [formData, setFormData] = useState({
        code: product.code || '',
        name: product.name || '',
        price: product.price || '',
        unit: product.unit || '',
    });
    const [processing, setProcessing] = useState(false);

    // อ่าน query params จาก URL เพื่อส่งกลับไปเมื่อ redirect
    const urlParams = new URLSearchParams(window.location.search);
    const searchParams = {
        code: urlParams.get('code') || '',
        name: urlParams.get('name') || '',
        unit: urlParams.get('unit') || '',
        price: urlParams.get('price') || '',
        status: urlParams.get('status') || '',
        page: urlParams.get('page') || '',
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setProcessing(true);
        
        // สร้าง query params สำหรับ redirect กลับ
        const redirectParams = new URLSearchParams();
        if (searchParams.code) redirectParams.set('code', searchParams.code);
        if (searchParams.name) redirectParams.set('name', searchParams.name);
        if (searchParams.unit) redirectParams.set('unit', searchParams.unit);
        if (searchParams.price) redirectParams.set('price', searchParams.price);
        if (searchParams.status) redirectParams.set('status', searchParams.status);
        if (searchParams.page) redirectParams.set('page', searchParams.page);
        
        const queryString = redirectParams.toString();
        const redirectUrl = queryString ? `/products?${queryString}` : '/products';
        
        // อัพเดทใน cache ก่อน (optimistic update)
        updateProductInCache(product.id, {
            code: formData.code,
            name: formData.name,
            price: parseFloat(formData.price),
            unit: formData.unit,
        });
        
        router.put(`/products/${product.id}`, {
            ...formData,
            _redirect: redirectUrl, // ส่ง redirect URL ไปด้วย
        }, {
            onFinish: () => setProcessing(false),
            preserveScroll: true,
            preserveState: false, // ไม่ preserve state เพื่อให้โหลดข้อมูลใหม่ (แต่จะใช้ cache)
        });
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // สร้าง cancel URL พร้อม query params
    const cancelParams = new URLSearchParams();
    if (searchParams.code) cancelParams.set('code', searchParams.code);
    if (searchParams.name) cancelParams.set('name', searchParams.name);
    if (searchParams.unit) cancelParams.set('unit', searchParams.unit);
    if (searchParams.price) cancelParams.set('price', searchParams.price);
    if (searchParams.status) cancelParams.set('status', searchParams.status);
    if (searchParams.page) cancelParams.set('page', searchParams.page);
    const cancelUrl = cancelParams.toString() ? `/products?${cancelParams.toString()}` : '/products';

    return (
        <AppLayout title="แก้ไขสินค้า">
            <Head title="แก้ไขสินค้า" />
            
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-red-50 py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl mx-auto">
                    {/* Header */}
                    <div className="mb-6">
                        <h1 className="text-2xl font-bold text-gray-900">แก้ไขสินค้า</h1>
                        <p className="mt-1 text-sm text-gray-600">แก้ไขข้อมูลสินค้า: {product.name}</p>
                    </div>

                    {/* Form */}
                    <div className="bg-white/80 backdrop-blur-md rounded-xl shadow-lg p-6 border border-red-100">
                        <form onSubmit={handleSubmit}>
                            {/* บาร์โค้ดสินค้า */}
                            <div className="mb-4">
                                <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2">
                                    บาร์โค้ดสินค้า <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="code"
                                    id="code"
                                    value={formData.code}
                                    onChange={handleChange}
                                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                                        errors?.code ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                    placeholder="กรอกบาร์โค้ดสินค้า"
                                />
                                {errors?.code && (
                                    <p className="mt-1 text-sm text-red-600">{errors.code}</p>
                                )}
                            </div>

                            {/* ชื่อสินค้า */}
                            <div className="mb-4">
                                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                                    ชื่อสินค้า <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    id="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                                        errors?.name ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                    placeholder="กรอกชื่อสินค้า"
                                />
                                {errors?.name && (
                                    <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                                )}
                            </div>

                            {/* ราคา */}
                            <div className="mb-4">
                                <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-2">
                                    ราคา (บาท) <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    name="price"
                                    id="price"
                                    value={formData.price}
                                    onChange={handleChange}
                                    step="0.01"
                                    min="0"
                                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                                        errors?.price ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                    placeholder="0.00"
                                />
                                {errors?.price && (
                                    <p className="mt-1 text-sm text-red-600">{errors.price}</p>
                                )}
                            </div>

                            {/* หน่วยสินค้า */}
                            <div className="mb-6">
                                <label htmlFor="unit" className="block text-sm font-medium text-gray-700 mb-2">
                                    หน่วยสินค้า <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="unit"
                                    id="unit"
                                    value={formData.unit}
                                    onChange={handleChange}
                                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                                        errors?.unit ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                    placeholder="เช่น ชิ้น, กล่อง, ลัง"
                                />
                                {errors?.unit && (
                                    <p className="mt-1 text-sm text-red-600">{errors.unit}</p>
                                )}
                            </div>

                            {/* Buttons */}
                            <div className="flex justify-end space-x-3">
                                <Link
                                    href={cancelUrl}
                                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors"
                                >
                                    ยกเลิก
                                </Link>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {processing ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
