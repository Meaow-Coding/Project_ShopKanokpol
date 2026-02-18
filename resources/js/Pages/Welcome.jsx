import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '../Layouts/AppLayout';

export default function Welcome() {
    return (
        <AppLayout title="Welcome">
            <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
                <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                    <div className="p-6 text-gray-900">
                        <h2 className="text-2xl font-semibold mb-4">Laravel + Inertia.js + React</h2>
                        <p className="mb-4">โปรเจกต์ของคุณพร้อมใช้งานแล้ว!</p>
                        <ul className="list-disc list-inside space-y-2">
                            <li>✅ Inertia.js ติดตั้งแล้ว</li>
                            <li>✅ React v18.2.0 ติดตั้งแล้ว</li>
                            <li>✅ Tailwind CSS v4.1.11 ติดตั้งแล้ว</li>
                        </ul>
                    </div>
                </div>

                <div className="mt-6 flex gap-4">
                    <Link
                        href="/"
                        className="inline-block px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition"
                    >
                        ไปยังหน้าเลือกสินค้า →
                    </Link>
                    <Link
                        href="/orders"
                        className="inline-block px-6 py-3 bg-indigo-500 text-white font-semibold rounded-lg hover:bg-indigo-600 transition"
                    >
                        ไปยังหน้ารายการออเดอร์ →
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}
