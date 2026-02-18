@extends('layouts.app')

@section('title', 'จัดการสินค้า')

@push('styles')
<style>
    /* ป้องกัน smooth scroll ที่อาจทำให้ layout ขยับ */
    html {
        scroll-behavior: auto !important;
        /* บังคับให้มี scrollbar space ตลอดเวลา เพื่อป้องกัน layout shift */
        overflow-y: scroll;
    }
</style>
@endpush

@section('content')
<div class="py-6">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <!-- Toast Notification -->
        @if(session('success'))
        <div id="toast" class="fixed left-4 top-20 z-50 p-4 bg-green-500 text-white rounded-lg shadow-lg transition-all duration-300 ease-in-out opacity-0 -translate-x-full">
            <div class="flex items-center">
                <svg class="w-5 h-5 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <span class="font-medium">{{ session('success') }}</span>
            </div>
        </div>
        @endif

        <!-- Header -->
        <div class="mb-6 flex justify-between items-center">
            <h1 class="text-2xl font-bold text-gray-900">จัดการสินค้า</h1>
            <a href="{{ route('products.create') }}" class="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors">
                <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
                </svg>
                เพิ่มสินค้า
            </a>
        </div>

        <!-- Search Form -->
        <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
            <form method="GET" action="{{ route('products.index') }}" id="searchForm">
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                    <!-- บาร์โค้ดสินค้า -->
                    <div>
                        <label for="code" class="block text-sm font-medium text-gray-700 mb-2">บาร์โค้ดสินค้า</label>
                        <input type="text" 
                               name="code" 
                               id="code" 
                               value="{{ request('code') }}"
                               class="search-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                               placeholder="ค้นหาบาร์โค้ด">
                    </div>

                    <!-- ชื่อสินค้า -->
                    <div>
                        <label for="name" class="block text-sm font-medium text-gray-700 mb-2">ชื่อสินค้า</label>
                        <input type="text" 
                               name="name" 
                               id="name" 
                               value="{{ request('name') }}"
                               class="search-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                               placeholder="ค้นหาชื่อสินค้า (พิมพ์อย่างน้อย 2 ตัวอักษร)">
                    </div>

                    <!-- หน่วยสินค้า -->
                    <div>
                        <label for="unit" class="block text-sm font-medium text-gray-700 mb-2">หน่วยสินค้า</label>
                        <input type="text" 
                               name="unit" 
                               id="unit" 
                               value="{{ request('unit') }}"
                               class="search-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                               placeholder="ค้นหาหน่วย (พิมพ์อย่างน้อย 2 ตัวอักษร)">
                    </div>

                    <!-- ราคา -->
                    <div>
                        <label for="price" class="block text-sm font-medium text-gray-700 mb-2">ราคา (บาท)</label>
                        <input type="number" 
                               name="price" 
                               id="price"
                               value="{{ request('price') }}"
                               step="0.01"
                               min="0"
                               class="search-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                               placeholder="ค้นหาราคา">
                    </div>
                </div>

                <!-- Search Buttons -->
                <div class="flex justify-end space-x-3">
                    <a href="{{ route('products.index') }}" class="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors text-sm">
                        ล้างค่า
                    </a>
                    <div class="flex items-center text-sm text-gray-500">
                        <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        ค้นหาอัตโนมัติ
                    </div>
                </div>

                <!-- Mobile Clear Search Button -->
                <div class="md:hidden mt-4">
                    <button type="button" id="clearSearchMobile" class="w-full px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg transition-colors text-sm flex items-center justify-center">
                        <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                        ล้างการค้นหา
                    </button>
                </div>
            </form>
        </div>

        <!-- Products Table -->
        <div class="bg-white rounded-lg shadow overflow-hidden">
            <div class="overflow-x-auto">
                <table class="min-w-full divide-y divide-gray-200 table-fixed">
                    <thead class="bg-gray-50">
                        <tr>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">บาร์โค้ด</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[35%]">ชื่อสินค้า</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">ราคา</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">หน่วย</th>
                            <th scope="col" class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-[25%]">จัดการ</th>
                        </tr>
                    </thead>
                    <tbody id="productsTableBody" class="bg-white divide-y divide-gray-200">
                        @forelse($products as $product)
                        <tr class="hover:bg-gray-50 {{ $product->trashed() ? 'bg-gray-100 opacity-75' : '' }}">
                            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium {{ $product->trashed() ? 'text-gray-500' : 'text-gray-900' }}">
                                @if($product->trashed())
                                <svg class="w-4 h-4 inline-block mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"></path>
                                </svg>
                                @endif
                                @if($product->code)
                                    {{ $product->code }}
                                @else
                                    <span class="text-gray-400 italic">ไม่มีบาร์โค้ด</span>
                                @endif
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm {{ $product->trashed() ? 'text-gray-500' : 'text-gray-900' }}">
                                {{ $product->name }}
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm {{ $product->trashed() ? 'text-gray-500' : 'text-gray-900' }}">
                                {{ number_format($product->price, 2) }} บาท
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm {{ $product->trashed() ? 'text-gray-500' : 'text-gray-900' }}">
                                {{ $product->unit }}
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                <div class="inline-flex gap-2">
                                    @if(isset($product->id) && $product->id)
                                    <a href="{{ route('products.edit', $product->id) }}?code={{ request('code') }}&name={{ request('name') }}&unit={{ request('unit') }}&price={{ request('price') }}&page={{ request('page', 1) }}" class="inline-flex items-center justify-center px-3 py-1.5 w-24 bg-yellow-500 hover:bg-yellow-600 text-white rounded-md transition-colors">
                                        <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                                        </svg>
                                        แก้ไข
                                    </a>
                                    @else
                                    <span class="inline-flex items-center justify-center px-3 py-1.5 w-24 bg-gray-300 text-gray-500 rounded-md cursor-not-allowed">
                                        <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                                        </svg>
                                        แก้ไข
                                    </span>
                                    @endif
                                    
                                    <!-- ปุ่มสลับสถานะ แสดง/ซ่อน -->
                                    @if(isset($product->id) && $product->id)
                                    <form action="{{ route('products.toggle-status', $product->id) }}" method="POST" class="inline toggle-form">
                                        @csrf
                                        <input type="hidden" name="search_code" value="{{ request('code') }}">
                                        <input type="hidden" name="search_name" value="{{ request('name') }}">
                                        <input type="hidden" name="search_unit" value="{{ request('unit') }}">
                                        <input type="hidden" name="search_price" value="{{ request('price') }}">
                                        <input type="hidden" name="page" value="{{ request('page', 1) }}">
                                        
                                        @if($product->trashed())
                                            <button type="submit" class="inline-flex items-center justify-center px-3 py-1.5 w-20 bg-gray-500 hover:bg-gray-600 text-white rounded-md transition-colors">
                                                <svg class="w-4 h-4 mr-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"></path>
                                                </svg>
                                                ซ่อน
                                            </button>
                                        @else
                                            <button type="submit" class="inline-flex items-center justify-center px-3 py-1.5 w-20 bg-green-500 hover:bg-green-600 text-white rounded-md transition-colors">
                                                <svg class="w-4 h-4 mr-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                                                </svg>
                                                แสดง
                                            </button>
                                            @endif
                                        </form>
                                    @else
                                    <span class="inline-flex items-center justify-center px-3 py-1.5 w-20 bg-gray-300 text-gray-500 rounded-md cursor-not-allowed">
                                        <svg class="w-4 h-4 mr-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"></path>
                                        </svg>
                                        N/A
                                    </span>
                                    @endif
                                    </div>
                                </td>
                            </tr>
                        @empty
                        <tr>
                            <td colspan="5" class="px-6 py-12 text-center text-gray-500">
                                <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path>
                                </svg>
                                <p class="mt-2">ไม่มีสินค้าในระบบ</p>
                            </td>
                        </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>

            <!-- Pagination -->
            <div id="paginationContainer" class="px-6 py-4 border-t border-gray-200">
                @if($products->hasPages())
                    {{ $products->links() }}
                @endif
            </div>
        </div>
    </div>
</div>

<!-- Scroll to Top Button (Mobile Only) -->
<button id="scrollToTopBtn" class="fixed bottom-6 left-6 md:hidden bg-blue-600 hover:bg-blue-700 text-white rounded-full p-3 shadow-lg transition-all duration-300 opacity-0 pointer-events-none z-50">
    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18"></path>
    </svg>
</button>

<script>
document.addEventListener('DOMContentLoaded', function() {
    const searchForm = document.getElementById('searchForm');
    const searchInputs = document.querySelectorAll('.search-input');
    let debounceTimer;

    // ฟังก์ชัน debounce เพื่อหน่วงเวลาก่อนค้นหา
    function debounceSearch() {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            submitSearch();
        }, 500); // รอ 500ms หลังจากหยุดพิมพ์
    }

    // ฟังก์ชันค้นหาด้วย AJAX
    function submitSearch() {
        let shouldSearch = false;
        
        // ตรวจสอบบาร์โค้ด (ค้นหาได้ทันทีไม่ต้องรอ 2 ตัว)
        const code = document.getElementById('code');
        if (code && code.value.trim().length > 0) {
            shouldSearch = true;
        }

        // ตรวจสอบชื่อสินค้าและหน่วย (ต้อง 2 ตัวอักษรขึ้นไป)
        const textInputs = ['name', 'unit'];
        textInputs.forEach(id => {
            const input = document.getElementById(id);
            if (input && input.value.trim().length >= 2) {
                shouldSearch = true;
            }
        });

        // ตรวจสอบ number input (price)
        const price = document.getElementById('price');
        if (price && price.value !== '') {
            shouldSearch = true;
        }

        // ตรวจสอบว่าทุกช่องว่าง
        let allEmpty = true;
        if (code && code.value.trim().length > 0) {
            allEmpty = false;
        }
        textInputs.forEach(id => {
            const input = document.getElementById(id);
            if (input && input.value.trim().length > 0) {
                allEmpty = false;
            }
        });
        if (price && price.value !== '') {
            allEmpty = false;
        }

        // ถ้าทุกช่องว่าง ให้ค้นหาเพื่อแสดงทั้งหมด
        if (allEmpty) {
            shouldSearch = true;
        }

        if (shouldSearch) {
            performAjaxSearch();
        }
    }

    // ฟังก์ชันทำ AJAX search
    function performAjaxSearch() {
        const formData = new FormData(searchForm);
        const params = new URLSearchParams(formData);

        // ลบ deleted_at ออกเพื่อป้องกัน parsing error
        params.delete('deleted_at');

        // แสดง loading state
        const tbody = document.getElementById('productsTableBody');
        const paginationContainer = document.getElementById('paginationContainer');
        tbody.style.opacity = '0.5';

        // ส่ง request
        fetch('{{ route("products.search") }}?' + params.toString(), {
            method: 'GET',
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'Accept': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            // อัพเดท table body
            tbody.innerHTML = data.tableRows;
            tbody.style.opacity = '1';

            // อัพเดท pagination
            paginationContainer.innerHTML = data.pagination;

            // อัพเดท URL โดยไม่ reload หน้า
            const newUrl = '{{ route("products.index") }}?' + params.toString();
            window.history.pushState({}, '', params.toString() ? newUrl : '{{ route("products.index") }}');

            // Re-bind toggle form events
            bindToggleForms();
            
            // Bind pagination links
            bindPaginationLinks();
        })
        .catch(error => {
            console.error('Error:', error);
            tbody.style.opacity = '1';
        });
    }

    // ฟังก์ชัน bind pagination links ให้ทำงานผ่าน AJAX
    function bindPaginationLinks() {
        const paginationLinks = document.querySelectorAll('#paginationContainer a');
        paginationLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                const url = new URL(this.href);
                const params = url.searchParams;

                // ลบ deleted_at ออกเพื่อป้องกัน parsing error
                params.delete('deleted_at');

                // ใช้ params จาก pagination link โดยตรง (Laravel pagination จะมี search params อยู่แล้ว)
                // ไม่ต้องเพิ่มจาก form เพราะจะทำให้ page number ไม่ตรง

                // ค้นหาด้วย pagination
                performPaginationSearch(params);
            });
        });
    }

    // ฟังก์ชันค้นหาพร้อม pagination
    function performPaginationSearch(params) {
        const tbody = document.getElementById('productsTableBody');
        const paginationContainer = document.getElementById('paginationContainer');
        tbody.style.opacity = '0.5';

        fetch('{{ route("products.search") }}?' + params.toString(), {
            method: 'GET',
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'Accept': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            tbody.innerHTML = data.tableRows;
            tbody.style.opacity = '1';
            paginationContainer.innerHTML = data.pagination;

            // Sync form inputs กับ URL params เพื่อให้ form ตรงกับ URL
            syncFormWithParams(params);

            // อัพเดท URL
            const newUrl = '{{ route("products.index") }}?' + params.toString();
            window.history.pushState({}, '', newUrl);

            // Scroll to top of table
            document.querySelector('.bg-white.rounded-lg.shadow').scrollIntoView({ behavior: 'smooth', block: 'start' });

            bindToggleForms();
            bindPaginationLinks();
        })
        .catch(error => {
            console.error('Error:', error);
            tbody.style.opacity = '1';
        });
    }

    // ฟังก์ชัน sync form inputs กับ URL params
    function syncFormWithParams(params) {
        const codeInput = document.getElementById('code');
        const nameInput = document.getElementById('name');
        const unitInput = document.getElementById('unit');
        const priceInput = document.getElementById('price');

        if (codeInput) codeInput.value = params.get('code') || '';
        if (nameInput) nameInput.value = params.get('name') || '';
        if (unitInput) unitInput.value = params.get('unit') || '';
        if (priceInput) priceInput.value = params.get('price') || '';
    }

    // เพิ่ม event listener ให้กับทุก input
    searchInputs.forEach(input => {
        // สำหรับ text input
        if (input.type === 'text') {
            input.addEventListener('input', debounceSearch);
        }
        // สำหรับ number input
        else if (input.type === 'number') {
            input.addEventListener('input', debounceSearch);
        }
    });

    // ป้องกันการ submit ด้วย Enter ถ้ายังไม่ครบเงื่อนไข
    searchForm.addEventListener('submit', function(e) {
        e.preventDefault();
        submitSearch();
    });

    // ฟังก์ชัน bind toggle forms
    function bindToggleForms() {
        const toggleForms = document.querySelectorAll('.toggle-form');
        toggleForms.forEach(form => {
            form.removeEventListener('submit', handleToggleSubmit); // ลบ event เก่าก่อน
            form.addEventListener('submit', handleToggleSubmit);
        });
    }

    // Handler สำหรับ toggle form submit
    function handleToggleSubmit(e) {
        // เก็บตำแหน่ง scroll ปัจจุบัน
        sessionStorage.setItem('scrollPosition', window.scrollY);
    }

    // เรียก bind เมื่อโหลดครั้งแรก
    bindToggleForms();
    bindPaginationLinks();

    // ปุ่มล้างการค้นหา (Mobile)
    const clearSearchMobileBtn = document.getElementById('clearSearchMobile');
    if (clearSearchMobileBtn) {
        clearSearchMobileBtn.addEventListener('click', function() {
            // ล้างค่าทุก input
            document.getElementById('code').value = '';
            document.getElementById('name').value = '';
            document.getElementById('unit').value = '';
            document.getElementById('price').value = '';
            
            // Redirect ไปหน้าแรก
            window.location.href = '{{ route("products.index") }}';
        });
    }

    // ปุ่มเลื่อนขึ้นบนสุด (Mobile)
    const scrollToTopBtn = document.getElementById('scrollToTopBtn');
    
    function toggleScrollToTopButton() {
        if (window.innerWidth < 768) { // Mobile only
            if (window.pageYOffset > 300) {
                scrollToTopBtn.style.opacity = '1';
                scrollToTopBtn.style.pointerEvents = 'auto';
            } else {
                scrollToTopBtn.style.opacity = '0';
                scrollToTopBtn.style.pointerEvents = 'none';
            }
        } else {
            scrollToTopBtn.style.opacity = '0';
            scrollToTopBtn.style.pointerEvents = 'none';
        }
    }

    // ตรวจสอบเมื่อ scroll
    window.addEventListener('scroll', toggleScrollToTopButton);
    
    // ตรวจสอบเมื่อ resize
    window.addEventListener('resize', toggleScrollToTopButton);
    
    // ตรวจสอบเมื่อโหลดครั้งแรก
    toggleScrollToTopButton();

    // คลิกปุ่มเลื่อนขึ้นบนสุด
    if (scrollToTopBtn) {
        scrollToTopBtn.addEventListener('click', function() {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
});

// กลับไปยังตำแหน่ง scroll เดิมหลัง page reload (ทำงานเร็วที่สุด)
(function() {
    const scrollPosition = sessionStorage.getItem('scrollPosition');
    if (scrollPosition) {
        // Restore scroll position ทันที (ไม่มี smooth animation)
        try {
            window.scrollTo({
                top: parseInt(scrollPosition),
                behavior: 'auto'
            });
        } catch (e) {
            // Fallback สำหรับ browser เก่า
            window.scrollTo(0, parseInt(scrollPosition));
        }
        sessionStorage.removeItem('scrollPosition');
    }

    // Toast Notification - แสดง 2 วิ แล้วเลือนหายไป
    const toast = document.getElementById('toast');
    if (toast) {
        // แสดง toast - slide in จากซ้าย
        setTimeout(() => {
            toast.style.opacity = '1';
            toast.classList.remove('-translate-x-full');
            toast.classList.add('translate-x-0');
        }, 100);

        // เริ่ม fade out และ slide out หลัง 2 วินาที
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.classList.add('-translate-x-full');
            toast.classList.remove('translate-x-0');
            
            // ลบ element ออกจาก DOM หลังจาก animation เสร็จ
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 2000);
    }
})();
</script>
@endsection