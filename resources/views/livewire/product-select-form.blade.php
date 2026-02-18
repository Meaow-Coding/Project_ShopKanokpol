<div class="p-4 sm:p-6 product-select-form-root">
    <div class="max-w-6xl mx-auto">
        @if($successMessage)
            <div class="mb-4 rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                {{ $successMessage }}
            </div>
        @endif

        @if($errorMessage)
            <div class="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {{ $errorMessage }}
            </div>
        @endif

        <div class="bg-white border border-gray-200 shadow-sm mb-3">
            <div class="flex flex-wrap items-center gap-2 px-3 py-2">
                <span class="text-sm font-semibold text-gray-900">
                    @if($isEditMode)
                        แก้ไขออเดอร์ #{{ $orderId }}
                    @else
                        ฟอร์มเลือกสินค้า
                    @endif
                </span>
                <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 ml-auto w-full sm:w-auto">
                    <div class="grid grid-cols-1 sm:grid-cols-4 gap-2 w-full sm:w-[42rem]">
                        <div class="flex items-center gap-2">
                            <label class="sr-only" for="customerName">ชื่อลูกค้า</label>
                            <input
                                id="customerName"
                                type="text"
                                wire:model.live="customerName"
                                placeholder="หน้าร้าน"
                                class="h-9 w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm"
                            />
                        </div>
                        <div class="flex items-center gap-2">
                            <label class="sr-only" for="search-code">ค้นหารหัสสินค้า</label>
                            <input
                                type="text"
                                id="search-code"
                                wire:model.live="searchCode"
                                placeholder="รหัสสินค้า"
                                class="h-9 w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm"
                            />
                        </div>
                        <div class="flex items-center gap-2">
                            <label class="sr-only" for="search-name">ค้นหาชื่อสินค้า</label>
                            <input
                                type="text"
                                id="search-name"
                                wire:model.live="searchName"
                                placeholder="ชื่อสินค้า"
                                class="h-9 w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm"
                            />
                        </div>
                        <div class="flex items-center gap-2">
                            <label class="sr-only" for="search-unit">ค้นหาหน่วยสินค้า</label>
                            <input
                                type="text"
                                id="search-unit"
                                wire:model.live="searchUnit"
                                placeholder="หน่วยสินค้า"
                                class="h-9 w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm"
                            />
                        </div>
                    </div>
                    
                    <div class="flex items-center gap-1.5 sm:gap-2 flex-nowrap sm:flex-wrap justify-between w-full sm:w-auto">
                        @if(!$showSummary)
                        <button 
                            type="button" 
                            wire:click="clearSearch"
                            class="md:hidden px-3 py-1 bg-red-500 hover:bg-red-600 text-white font-medium rounded transition-colors text-xs flex items-center justify-center whitespace-nowrap"
                        >
                            <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                            </svg>
                            ล้างการค้นหา
                        </button>
                        @endif
                        <div class="flex items-center gap-1.5 sm:gap-2 flex-nowrap sm:flex-wrap ml-auto">
                            <a
                                href="{{ route('orders.index') }}"
                                class="px-3 py-1 sm:px-3 sm:py-1.5 bg-slate-600 text-white rounded hover:bg-slate-700 transition text-xs sm:text-sm font-semibold whitespace-nowrap"
                        >
                                <span class="hidden sm:inline">ดูรายการที่บันทึก</span>
                                <span class="sm:hidden">รายการสินค้า</span>
                        </a>
                        @if(!$showSummary)
                            <button
                                wire:click="confirmOrder"
                                @disabled($selectedProductsData->count() === 0)
                                    class="px-3 py-1 sm:px-3 sm:py-1.5 rounded transition text-xs sm:text-sm font-semibold whitespace-nowrap {{ $selectedProductsData->count() > 0 ? 'bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer' : 'bg-gray-300 text-gray-500 cursor-not-allowed' }}"
                            >
                                    <span class="hidden sm:inline">ไปหน้ายืนยัน</span>
                                    <span class="sm:hidden">ยืนยันรายการ</span>
                            </button>
                        @endif
                        @if($showSummary)
                            <button
                                wire:click="goBack"
                                    class="px-3 py-1 sm:px-3 sm:py-1.5 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition text-xs sm:text-sm font-semibold whitespace-nowrap"
                            >
                                    <span class="hidden sm:inline">กลับหน้าหลัก</span>
                                    <span class="sm:hidden">กลับ</span>
                            </button>
                        @endif
                        </div>
                    </div>
                    </div>
                </div>
            </div>
        </div>

        @if(!$showSummary)

        <!-- Products List -->
        @if($hasProductFilters)
            @if($products->count() > 0)
                <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 mb-2 space-y-3">
                    @foreach($products as $product)
                    <div class="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition">
                        <div class="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-4">
                            <!-- ข้อมูลสินค้า (1/3) -->
                            <div class="flex flex-col gap-1.5">
                                <h3 class="font-bold text-gray-900 text-sm">{{ $product->name }}</h3>
                                <div class="text-xs text-gray-600">
                                    <span class="font-medium">รหัส:</span> {{ $product->code }}
                                </div>
                                <div class="text-base font-bold text-blue-600">
                                    ราคา: {{ number_format($product->price, 2) }} บาท/{{ $product->unit }}
                                </div>
                            </div>

                            <!-- การจัดการสินค้า (2/3) -->
                            <div class="flex flex-col gap-3">
                                @if(in_array($product->id, $selectedProducts))
                                    <!-- แสดงเมื่อเลือกสินค้าแล้ว -->
                                    <div class="bg-green-50 border border-green-200 rounded-lg p-3">
                                        <div class="flex items-center justify-between mb-2">
                                            <span class="text-xs font-semibold text-green-700">เพิ่มในรายการแล้ว</span>
                                            <button
                                                wire:click="removeProduct({{ $product->id }})"
                                                class="px-3 py-1 bg-red-500 text-white rounded text-xs hover:bg-red-600 transition"
                                            >
                                                ลบออกจากรายการ
                                            </button>
                                        </div>
                                        
                                        <div class="flex flex-col gap-2">
                                            <div class="flex items-center gap-2">
                                                <span class="text-xs font-medium text-gray-700">จำนวน:</span>
                                                <input
                                                    type="number"
                                                    wire:model.live="quantities.{{ $product->id }}"
                                                    min="1"
                                                    class="w-20 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-center text-sm"
                                                />
                                                <span class="text-xs font-medium text-gray-700">{{ $product->unit }}</span>
                                            </div>
                                            
                                            <div class="flex flex-wrap gap-1">
                                                <button wire:click="adjustQuantity({{ $product->id }}, -10)" class="px-2 py-1 text-xs bg-gray-200 hover:bg-gray-300 rounded">-10</button>
                                                <button wire:click="adjustQuantity({{ $product->id }}, -5)" class="px-2 py-1 text-xs bg-gray-200 hover:bg-gray-300 rounded">-5</button>
                                                <button wire:click="decrementQuantity({{ $product->id }})" class="px-2 py-1 text-xs bg-gray-200 hover:bg-gray-300 rounded">-1</button>
                                                <button wire:click="incrementQuantity({{ $product->id }})" class="px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 rounded">+1</button>
                                                <button wire:click="adjustQuantity({{ $product->id }}, 5)" class="px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 rounded">+5</button>
                                                <button wire:click="adjustQuantity({{ $product->id }}, 10)" class="px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 rounded">+10</button>
                                            </div>

                                            <div class="text-xs font-bold text-gray-900 pt-2 border-t border-green-200">
                                                รวม: {{ number_format($product->price * ($quantities[$product->id] ?? 1), 2) }} บาท
                                            </div>
                                        </div>
                                    </div>
                                @else
                                    <!-- แสดงเมื่อยังไม่ได้เลือกสินค้า -->
                                    <div class="flex items-center justify-start h-full">
                                        <button
                                            wire:click="addProduct({{ $product->id }})"
                                            class="w-full px-4 py-3 bg-blue-600 text-white rounded-lg text-base font-bold hover:bg-blue-700 transition shadow-md hover:shadow-lg"
                                        >
                                            + เพิ่มสินค้านี้
                                        </button>
                                    </div>
                                @endif
                            </div>
                        </div>
                    </div>
                    @endforeach
                </div>
            @else
                <div class="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6 text-center text-gray-500 text-sm sm:text-base">
                    ไม่พบสินค้าที่ค้นหา
                </div>
            @endif
        @elseif($selectedProductsData->count() === 0)
            <div class="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6 text-center text-gray-500 text-sm sm:text-base">
                กรุณาใส่รหัสสินค้า ชื่อสินค้า หรือหน่วย เพื่อค้นหา
            </div>
        @endif

        <!-- Floating Cart Button -->
        @php
            $selectedQuantityTotal = 0;
            $selectedAmountTotal = 0;
            foreach ($selectedProductsData as $selectedProduct) {
                $qty = $quantities[$selectedProduct->id] ?? 1;
                $selectedQuantityTotal += $qty;
                $selectedAmountTotal += $selectedProduct->price * $qty;
            }
        @endphp

        @if($selectedProductsData->count() > 0)
            <div class="fixed bottom-6 right-6 z-50">
                <button
                    onclick="toggleCart()"
                    class="relative p-4 bg-indigo-600 text-white rounded-full shadow-lg hover:bg-indigo-700 transition-all hover:shadow-xl hover:scale-110"
                >
                    <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path>
                    </svg>
                    <span class="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-7 w-7 flex items-center justify-center shadow-md">
                        {{ $selectedProductsData->count() }}
                    </span>
                </button>
            </div>
        @endif

        <!-- Cart Popup -->
        <div id="cartPopup" class="hidden fixed inset-0 bg-black bg-opacity-50 z-50" onclick="if(event.target === this) toggleCart()">
            <div class="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl" onclick="event.stopPropagation()">
                <div class="flex flex-col h-full">
                    <!-- Header -->
                    <div class="flex items-center justify-between p-4 border-b border-gray-200 bg-indigo-600 text-white">
                        <div>
                            <h3 class="text-lg font-bold">รายการสินค้าที่เลือก</h3>
                            @if(!empty($customerName))
                                <p class="text-sm text-indigo-100">ลูกค้า: {{ $customerName }}</p>
                            @endif
                        </div>
                        <button onclick="toggleCart()" class="text-white hover:text-gray-200">
                            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                            </svg>
                        </button>
                    </div>

                    <!-- Cart Items -->
                    <div class="flex-1 overflow-y-auto p-4 space-y-3">
                        @if($selectedProductsData->count() > 0)
                            <div data-cart-items>
                            @foreach($selectedProductsData as $product)
                                @php
                                    $qty = $quantities[$product->id] ?? 1;
                                    $lineTotal = $product->price * $qty;
                                @endphp
                                <div class="border border-gray-200 rounded-lg p-3 bg-gray-50">
                                    <div class="flex justify-between items-start mb-2">
                                        <div class="flex-1">
                                            <h4 class="font-semibold text-sm text-gray-900">{{ $product->name }}</h4>
                                            <p class="text-xs text-gray-500">{{ $product->code }}</p>
                                            <p class="text-xs text-gray-600 mt-1">{{ number_format($product->price, 2) }} บาท/{{ $product->unit }}</p>
                                        </div>
                                        <button
                                            wire:click="removeProduct({{ $product->id }})"
                                            class="text-red-500 hover:text-red-700 ml-2"
                                        >
                                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                            </svg>
                                        </button>
                                    </div>

                                    <div class="flex items-center justify-between">
                                        <div class="flex items-center gap-2">
                                            <button wire:click="decrementQuantity({{ $product->id }})" class="px-2 py-1 bg-gray-200 hover:bg-gray-300 rounded text-sm">-</button>
                                            <input
                                                type="number"
                                                wire:model.live="quantities.{{ $product->id }}"
                                                min="1"
                                                class="w-16 px-2 py-1 border border-gray-300 rounded text-center text-sm"
                                            />
                                            <button wire:click="incrementQuantity({{ $product->id }})" class="px-2 py-1 bg-blue-100 hover:bg-blue-200 rounded text-sm">+</button>
                                            <span class="text-xs text-gray-600">{{ $product->unit }}</span>
                                        </div>
                                        <div class="text-sm font-bold text-gray-900">
                                            {{ number_format($lineTotal, 2) }} ฿
                                        </div>
                                    </div>

                                    <div class="flex gap-1 mt-2 flex-wrap">
                                        <button wire:click="adjustQuantity({{ $product->id }}, -10)" class="px-2 py-0.5 bg-gray-200 hover:bg-gray-300 rounded text-xs">-10</button>
                                        <button wire:click="adjustQuantity({{ $product->id }}, -5)" class="px-2 py-0.5 bg-gray-200 hover:bg-gray-300 rounded text-xs">-5</button>
                                        <button wire:click="adjustQuantity({{ $product->id }}, 5)" class="px-2 py-0.5 bg-blue-100 hover:bg-blue-200 rounded text-xs">+5</button>
                                        <button wire:click="adjustQuantity({{ $product->id }}, 10)" class="px-2 py-0.5 bg-blue-100 hover:bg-blue-200 rounded text-xs">+10</button>
                                    </div>
                                </div>
                            @endforeach
                            </div>
                        @else
                            <div class="flex flex-col items-center justify-center h-full text-gray-500" data-empty-cart>
                                <svg class="w-20 h-20 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path>
                                </svg>
                                <p class="text-center text-sm">ยังไม่มีสินค้าในตะกร้า</p>
                                <p class="text-center text-xs mt-1">เลือกสินค้าเพื่อเพิ่มลงในตะกร้า</p>
                            </div>
                        @endif
                    </div>

                    <!-- Footer Summary & Confirm -->
                    @if($selectedProductsData->count() > 0)
                        <div class="border-t border-gray-200 p-4 bg-gray-50 space-y-3">
                            <div class="space-y-2">
                                <div class="flex justify-between text-sm">
                                    <span class="text-gray-600">จำนวนรวม:</span>
                                    <span class="font-semibold text-gray-900">{{ number_format($selectedQuantityTotal) }} ชิ้น</span>
                                </div>
                                <div class="flex justify-between text-base">
                                    <span class="font-semibold text-gray-900">ยอดรวมทั้งหมด:</span>
                                    <span class="font-bold text-indigo-600 text-lg">{{ number_format($selectedAmountTotal, 2) }} บาท</span>
                                </div>
                            </div>
                            <button
                                wire:click="confirmOrder"
                                class="w-full px-4 py-3 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition shadow-md"
                            >
                                ยืนยันรายการ
                            </button>
                        </div>
                    @endif
                </div>
            </div>
        </div>

        @endif
    @if($showSummary)<div class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onclick="if(event.target === this) @this.call('goBack')">
            <div class="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden" onclick="event.stopPropagation()">
                <div class="flex flex-col h-full max-h-[90vh]">
                    <!-- Header -->
                    <div class="flex items-center justify-between p-4 border-b border-gray-200 bg-indigo-600 text-white">
                        <div>
                            <h3 class="text-lg font-bold">สรุปรายการสินค้า</h3>
                            @if(!empty($customerName))
                                <p class="text-sm text-indigo-100">ลูกค้า: {{ $customerName }}</p>
                            @endif
                        </div>
                        <button wire:click="goBack" class="text-white hover:text-gray-200">
                            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                            </svg>
                        </button>
                    </div>

                    <!-- Content -->
                    <div class="flex-1 overflow-y-auto p-4 space-y-4">
                        @php
                            $summaryTotalAmount = $selectedProductsData->sum(function($product) use ($quantities) {
                                $quantity = $quantities[$product->id] ?? 1;
                                return $product->price * $quantity;
                            });
                        @endphp

                        <div class="overflow-x-auto">
                            <table class="min-w-full divide-y divide-gray-200 text-sm">
                                <thead class="bg-gray-50">
                                    <tr>
                                        <th class="px-4 py-2 text-left font-medium text-gray-500 uppercase tracking-wider">ลำดับ</th>
                                        <th class="px-4 py-2 text-left font-medium text-gray-500 uppercase tracking-wider">ชื่อสินค้า</th>
                                        <th class="px-4 py-2 text-left font-medium text-gray-500 uppercase tracking-wider">จำนวน</th>
                                        <th class="px-4 py-2 text-left font-medium text-gray-500 uppercase tracking-wider">ราคา/หน่วย</th>
                                        <th class="px-4 py-2 text-left font-medium text-gray-500 uppercase tracking-wider">รวม (บาท)</th>
                                    </tr>
                                </thead>
                                <tbody class="bg-white divide-y divide-gray-200">
                                    @foreach($selectedProductsData as $index => $product)
                                        @php
                                            $quantity = $quantities[$product->id] ?? 1;
                                            $unitPrice = $product->price ?? 0;
                                            $lineTotal = $unitPrice * $quantity;
                                        @endphp
                                        <tr>
                                            <td class="px-4 py-2 text-gray-700">{{ $index + 1 }}</td>
                                            <td class="px-4 py-2 text-gray-700">{{ $product->name }}</td>
                                            <td class="px-4 py-2 text-gray-700">
                                                {{ $quantity }} {{ $product->unit }}
                                            </td>
                                            <td class="px-4 py-2 text-gray-700">
                                                {{ number_format($unitPrice, 2) }} บาท
                                            </td>
                                            <td class="px-4 py-2 text-gray-900 font-semibold">
                                                {{ number_format($lineTotal, 2) }}
                                            </td>
                                        </tr>
                                    @endforeach
                                </tbody>
                            </table>
                        </div>

                        <div class="bg-gray-50 border border-gray-200 rounded p-3 text-sm font-semibold text-gray-900 text-right">
                            รวมทั้งสิ้น: {{ number_format($summaryTotalAmount, 2) }} บาท
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">ข้อความสรุป</label>
                            <textarea
                                id="summary-text"
                                rows="6"
                                class="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-gray-50 focus:outline-none"
                                readonly
                            >{{ $summaryText }}</textarea>
                            <p id="copy-feedback" class="mt-1 text-xs text-green-600 hidden">คัดลอกข้อความแล้ว</p>
                        </div>
                    </div>

                    <!-- Footer -->
                    <div class="border-t border-gray-200 p-4 bg-gray-50">
                        <div class="flex flex-wrap gap-2 justify-end">
                            <button
                                type="button"
                                class="px-4 py-2 bg-slate-500 text-white rounded hover:bg-slate-600 transition text-sm"
                                onclick="copySummaryText()"
                            >
                                คัดลอกข้อความ
                            </button>
                            <button
                                wire:click="goBack"
                                class="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition text-sm"
                            >
                                ย้อนกลับ
                            </button>
                            <button
                                wire:click="saveOrder"
                                class="px-4 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition text-sm"
                            >
                                @if($isEditMode)
                                    อัพเดทออเดอร์
                                @else
                                    เพิ่มออเดอร์
                                @endif
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    @endif<button id="scrollToTopBtn" class="fixed bottom-6 left-6 md:hidden bg-blue-600 hover:bg-blue-700 text-white rounded-full p-3 shadow-lg transition-all duration-300 opacity-0 pointer-events-none z-40">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18"></path>
        </svg>
    </button><script>
    function toggleCart() {
        const popup = document.getElementById('cartPopup');
        if (popup) {
            popup.classList.toggle('hidden');
        }
    }

    // จดจำสถานะตะกร้าระหว่าง Livewire re-render
    let wasCartPopupOpen = false;

    document.addEventListener('livewire:initialized', () => {
        Livewire.hook('morph.updating', () => {
            const popup = document.getElementById('cartPopup');
            wasCartPopupOpen = popup ? !popup.classList.contains('hidden') : false;
        });

        Livewire.hook('morph.updated', () => {
            const popup = document.getElementById('cartPopup');
            if (!popup) return;

            const hasItems = popup.querySelector('[data-cart-items]');
            const isEmpty = popup.querySelector('[data-empty-cart]');

            if (wasCartPopupOpen && hasItems) {
                popup.classList.remove('hidden'); // เปิดต่อเนื่อง
            } else if (isEmpty) {
                popup.classList.add('hidden'); // ปิดเมื่อว่าง
            }

            wasCartPopupOpen = popup ? !popup.classList.contains('hidden') : false;
        });
    });

    function copySummaryText() {
        const textarea = document.getElementById('summary-text');
        const feedback = document.getElementById('copy-feedback');

        if (!textarea) return;

        const previousReadOnly = textarea.hasAttribute('readonly');
        textarea.removeAttribute('readonly');
        textarea.select();
        textarea.setSelectionRange(0, textarea.value.length);

        const success = document.execCommand('copy');

        if (previousReadOnly) {
            textarea.setAttribute('readonly', 'readonly');
        }

        if (feedback) {
            feedback.textContent = success ? 'คัดลอกข้อความแล้ว' : 'ไม่สามารถคัดลอกข้อความได้';
            feedback.classList.remove('hidden');
            setTimeout(() => feedback.classList.add('hidden'), 2000);
        }
    }

    if (!window.__productSelectInitialized) {
        window.__productSelectInitialized = true;

        document.addEventListener('livewire:load', () => {
            const baseUrl = () => location.pathname + location.search;
            const cleanState = () => history.replaceState({ view: 'list' }, '', baseUrl());

            window.__productSelectSummaryActive = false;
            window.__productSelectIgnorePopstate = false;
            cleanState();

            const enterSummary = () => {
                if (window.__productSelectSummaryActive) return;
                window.__productSelectSummaryActive = true;
                history.pushState({ view: 'summary' }, '', baseUrl() + '#summary');
            };

            const exitSummary = () => {
                if (!window.__productSelectSummaryActive) return;
                window.__productSelectSummaryActive = false;

                if (location.hash === '#summary') {
                    history.replaceState({ view: 'list' }, '', baseUrl());
                    setTimeout(() => {
                        if (location.hash === '#summary') {
                            location.hash = '';
                        }
                    }, 50);
                }

                cleanState();
            };

            window.addEventListener('summary-mode', event => {
                const show = !!(event.detail && event.detail.show);
                show ? enterSummary() : exitSummary();
            });

            window.addEventListener('popstate', () => {
                if (window.__productSelectIgnorePopstate) {
                    window.__productSelectIgnorePopstate = false;
                    cleanState();
                    return;
                }

                if (window.__productSelectSummaryActive) {
                    window.__productSelectSummaryActive = false;
                    Livewire.dispatch('browser-back');
                    cleanState();
                }
            });

            window.addEventListener('hashchange', () => {
                if (window.__productSelectSummaryActive && location.hash !== '#summary') {
                    window.__productSelectSummaryActive = false;
                    Livewire.dispatch('browser-back');
                    cleanState();
                }
            });
        });
    }

    // ปุ่มเลื่อนขึ้นบนสุด (Mobile)
    function initScrollToTopButton() {
        const scrollToTopBtn = document.getElementById('scrollToTopBtn');
        if (!scrollToTopBtn) return;
        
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
        scrollToTopBtn.addEventListener('click', function() {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    // เรียกใช้เมื่อ DOM พร้อม
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initScrollToTopButton);
    } else {
        initScrollToTopButton();
    }

    // เรียกใช้ใหม่เมื่อ Livewire re-render
    document.addEventListener('livewire:initialized', () => {
        Livewire.hook('morph.updated', () => {
            setTimeout(initScrollToTopButton, 100);
        });
    });
</script>
</div>
