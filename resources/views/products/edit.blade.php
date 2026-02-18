@extends('layouts.app')

@section('title', 'แก้ไขสินค้า')

@section('content')
<div class="py-6">
    <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <!-- Header -->
        <div class="mb-6">
            <h1 class="text-2xl font-bold text-gray-900">แก้ไขสินค้า</h1>
            <p class="mt-1 text-sm text-gray-600">แก้ไขข้อมูลสินค้า: {{ $product->name }}</p>
        </div>

        <!-- Form -->
        <div class="bg-white rounded-lg shadow-sm p-6">
            <form action="{{ route('products.update', $product) }}" method="POST">
                @csrf
                @method('PUT')
                
                <!-- Hidden inputs for search parameters -->
                <input type="hidden" name="search_code" value="{{ request('code') }}">
                <input type="hidden" name="search_name" value="{{ request('name') }}">
                <input type="hidden" name="search_unit" value="{{ request('unit') }}">
                <input type="hidden" name="search_price" value="{{ request('price') }}">
                <input type="hidden" name="search_page" value="{{ request('page', 1) }}">

                <!-- บาร์โค้ดสินค้า -->
                <div class="mb-4">
                    <label for="code" class="block text-sm font-medium text-gray-700 mb-2">บาร์โค้ดสินค้า <span class="text-red-500">*</span></label>
                    <input type="text" 
                           name="code" 
                           id="code" 
                           value="{{ old('code', $product->code) }}"
                           class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 @error('code') border-red-500 @enderror"
                           placeholder="กรอกบาร์โค้ดสินค้า">
                    @error('code')
                    <p class="mt-1 text-sm text-red-600">{{ $message }}</p>
                    @enderror
                </div>

                <!-- ชื่อสินค้า -->
                <div class="mb-4">
                    <label for="name" class="block text-sm font-medium text-gray-700 mb-2">ชื่อสินค้า <span class="text-red-500">*</span></label>
                    <input type="text" 
                           name="name" 
                           id="name" 
                           value="{{ old('name', $product->name) }}"
                           class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 @error('name') border-red-500 @enderror"
                           placeholder="กรอกชื่อสินค้า">
                    @error('name')
                    <p class="mt-1 text-sm text-red-600">{{ $message }}</p>
                    @enderror
                </div>

                <!-- ราคา -->
                <div class="mb-4">
                    <label for="price" class="block text-sm font-medium text-gray-700 mb-2">ราคา (บาท) <span class="text-red-500">*</span></label>
                    <input type="number" 
                           name="price" 
                           id="price" 
                           value="{{ old('price', $product->price) }}"
                           step="0.01"
                           min="0"
                           class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 @error('price') border-red-500 @enderror"
                           placeholder="0.00">
                    @error('price')
                    <p class="mt-1 text-sm text-red-600">{{ $message }}</p>
                    @enderror
                </div>

                <!-- หน่วยสินค้า -->
                <div class="mb-6">
                    <label for="unit" class="block text-sm font-medium text-gray-700 mb-2">หน่วยสินค้า <span class="text-red-500">*</span></label>
                    <input type="text" 
                           name="unit" 
                           id="unit" 
                           value="{{ old('unit', $product->unit) }}"
                           class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 @error('unit') border-red-500 @enderror"
                           placeholder="เช่น ชิ้น, กล่อง, ลัง">
                    @error('unit')
                    <p class="mt-1 text-sm text-red-600">{{ $message }}</p>
                    @enderror
                </div>

                <!-- Buttons -->
                <div class="flex justify-end space-x-3">
                    <a href="{{ route('products.index', request()->only(['code', 'name', 'unit', 'price', 'page'])) }}" class="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors">
                        ยกเลิก
                    </a>
                    <button type="submit" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors">
                        บันทึกการแก้ไข
                    </button>
                </div>
            </form>
        </div>
    </div>
</div>
@endsection

