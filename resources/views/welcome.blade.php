@extends('layouts.app')

@section('header')
    <header class="bg-white shadow">
        <div class="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
            <h1 class="text-3xl font-bold text-gray-900">ยินดีต้อนรับ</h1>
        </div>
    </header>
@endsection

@section('content')
    <div class="py-12">
        <div class="max-w-7xl mx-auto sm:px-6 lg:px-8 space-y-6">
            <div class="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                <div class="p-6 text-gray-900">
                    <h2 class="text-2xl font-semibold mb-4">Laravel + Livewire + Tailwind CSS</h2>
                    <p class="mb-4">โปรเจกต์ของคุณพร้อมใช้งานแล้ว!</p>
                    <ul class="list-disc list-inside space-y-2">
                        <li>✅ Livewire v3.6.4 ติดตั้งแล้ว</li>
                        <li>✅ Tailwind CSS v4.1.11 ติดตั้งแล้ว</li>
                        <li>✅ Vite configured</li>
                    </ul>
                </div>
            </div>

            <div>
                <livewire:counter />
            </div>

            <div class="mt-6 flex gap-4">
                <a
                    href="{{ route('product.select') }}"
                    class="inline-block px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition"
                >
                    ไปยังหน้าเลือกสินค้า →
                </a>
                <a
                    href="{{ route('orders.index') }}"
                    class="inline-block px-6 py-3 bg-indigo-500 text-white font-semibold rounded-lg hover:bg-indigo-600 transition"
                >
                    ไปยังหน้ารายการออเดอร์ →
                </a>
            </div>
        </div>
    </div>
@endsection

