import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';

export default function ProductsCreate() {
    const { errors } = usePage().props;
    const [formData, setFormData] = useState({
        code: '',
        name: '',
        price: '',
        unit: 'ชิ้น',
    });
    const [processing, setProcessing] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        setProcessing(true);
        
        router.post('/products', formData, {
            onFinish: () => setProcessing(false),
            onSuccess: () => {
                // Reset form after success
                setFormData({ code: '', name: '', price: '', unit: 'ชิ้น' });
            },
        });
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <AppLayout title="เพิ่มสินค้า">
            <Head title="เพิ่มสินค้า" />
            
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-red-50 py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl mx-auto">
                    {/* Header */}
                    <div className="mb-6 flex justify-between items-center">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">เพิ่มสินค้า</h1>
                            <p className="mt-1 text-sm text-gray-600">กรอกข้อมูลสินค้าใหม่</p>
                        </div>
                        <Link
                            href="/products"
                            className="inline-flex items-center px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-medium rounded-lg transition-colors"
                        >
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
                            </svg>
                            กลับไปจัดการสินค้า
                        </Link>
                    </div>

                    {/* Form */}
                    <div className="bg-white/80 backdrop-blur-md rounded-xl shadow-lg p-6 border border-blue-100">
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
                            <div className="flex justify-between items-center">
                                <button
                                    type="reset"
                                    onClick={() => setFormData({ code: '', name: '', price: '', unit: 'ชิ้น' })}
                                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors"
                                >
                                    <svg className="w-4 h-4 inline-block mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                                    </svg>
                                    ล้างฟอร์ม
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {processing ? 'กำลังบันทึก...' : (
                                        <>
                                            <svg className="w-4 h-4 inline-block mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                                            </svg>
                                            บันทึกและเพิ่มต่อ
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
