<div class="p-4 sm:p-6">
    <div class="max-w-5xl mx-auto space-y-4">
        <div class="flex justify-end">
            <a
                href="{{ route('product.select') }}"
                class="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 text-gray-700 rounded shadow-sm hover:bg-gray-50 transition text-xs sm:text-sm font-semibold"
            >
                <svg
                    class="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"></path>
                </svg>
                กลับไปหน้าเลือกสินค้า
            </a>
        </div>
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 space-y-3">
            <div>
                <label for="order-search" class="block text-sm font-medium text-gray-700 mb-2">
                    ค้นหารายการออเดอร์
                </label>
                <input
                    id="order-search"
                    type="text"
                    wire:model.live.debounce.300ms="search"
                    placeholder="ค้นหาด้วยรหัสออเดอร์ ชื่อลูกค้า หรือชื่อสินค้า..."
                    class="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                <div>
                    <label for="date-from" class="block text-sm font-medium text-gray-700 mb-1">
                        วันที่เริ่มต้น
                    </label>
                    <input
                        id="date-from"
                        type="date"
                        wire:model.live="dateFrom"
                        class="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                    />
                </div>
                <div>
                    <label for="date-to" class="block text-sm font-medium text-gray-700 mb-1">
                        วันที่สิ้นสุด
                    </label>
                    <input
                        id="date-to"
                        type="date"
                        wire:model.live="dateTo"
                        class="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                    />
                </div>
            </div>
        </div>

        @if($orders->count() > 0)
            <div class="space-y-3">
                @foreach($orders as $order)
                    @php
                        $totalQuantity = $order->items->sum('quantity');
                        $totalAmount = $order->items->sum(function ($item) {
                            return ($item->product->price ?? 0) * $item->quantity;
                        });
                        $isExpanded = in_array((string) $order->id, $expandedOrders ?? [], true);
                    @endphp
                    <div class="bg-white rounded-lg border border-gray-200 shadow-sm p-3 sm:p-4">
                        <div class="flex flex-wrap items-start gap-3 sm:gap-4">
                            <div class="flex-1 min-w-[220px] space-y-1">
                                <div class="text-sm font-semibold text-gray-900">
                                    รหัสออเดอร์: {{ $order->id }}
                                </div>
                                <div class="text-xs text-gray-500">
                                    บันทึกเมื่อ: {{ optional($order->created_at)->format('d/m/Y H:i') ?? '-' }}
                                </div>
                                <div class="text-xs text-gray-600">
                                    ลูกค้า: <span class="font-medium text-gray-800">{{ $order->customer_name ?: '-' }}</span>
                                </div>
                            </div>
                            <div class="text-sm text-gray-700 font-semibold">
                                รายการทั้งหมด: {{ $order->items->count() }} รายการ
                            </div>
                            <div class="text-sm text-gray-700 font-semibold">
                                จำนวนรวม: {{ $totalQuantity }}
                            </div>
                            <div class="ml-auto text-right">
                                <div class="text-xs uppercase text-gray-500">ยอดรวมบิล</div>
                                <div class="text-lg font-semibold text-emerald-600">
                                    {{ number_format($totalAmount, 2) }} บาท
                                </div>
                            </div>
                        </div>
                        <div class="mt-3 flex flex-wrap justify-end gap-2">
                            <button
                                type="button"
                                wire:click="toggleOrderDetails('{{ $order->id }}')"
                                class="inline-flex items-center gap-1 px-3 py-1.5 border border-gray-300 text-gray-700 rounded hover:bg-gray-100 transition text-xs sm:text-sm font-semibold"
                            >
                                {{ $isExpanded ? 'ซ่อนรายการ' : 'ดูรายละเอียด' }}
                                <svg
                                    class="w-4 h-4 transition-transform {{ $isExpanded ? 'rotate-180' : '' }}"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="1.5"
                                    viewBox="0 0 24 24"
                                    xmlns="http://www.w3.org/2000/svg"
                                >
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6"></path>
                                </svg>
                            </button>
                            <a
                                href="{{ route('orders.edit', $order) }}"
                                class="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-600 text-white rounded hover:bg-amber-700 transition text-xs sm:text-sm font-semibold"
                            >
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                                </svg>
                                แก้ไข
                            </a>
                            <a
                                href="{{ route('orders.download', $order) }}"
                                class="inline-flex items-center gap-1 px-3 py-1.5 bg-sky-600 text-white rounded hover:bg-sky-700 transition text-xs sm:text-sm font-semibold"
                            >
                                ดาวน์โหลด .txt
                            </a>
                        </div>
                        @if($isExpanded)
                            <div class="mt-3 border border-gray-200 rounded bg-gray-50">
                                <div class="divide-y divide-gray-200">
                                    @forelse($order->items as $index => $item)
                                        @php
                                            $unitPrice = $item->product->price ?? 0;
                                            $lineTotal = $unitPrice * $item->quantity;
                                        @endphp
                                        <div class="flex flex-wrap items-center justify-between px-3 py-2 text-sm text-gray-700">
                                            <div class="flex-1 min-w-[180px] font-medium text-gray-900">
                                                {{ $index + 1 }}. {{ $item->product_name }}
                                            </div>
                                            <div class="text-xs sm:text-sm text-gray-600 whitespace-nowrap">
                                                {{ $item->quantity }}
                                                @if(optional($item->product)->unit)
                                                    <span>{{ optional($item->product)->unit }}</span>
                                                @endif
                                                x {{ number_format($unitPrice, 2) }} บาท
                                            </div>
                                            <div class="text-xs sm:text-sm font-semibold text-gray-800 whitespace-nowrap">
                                                รวม {{ number_format($lineTotal, 2) }} บาท
                                            </div>
                                        </div>
                                    @empty
                                        <div class="px-3 py-2 text-sm text-gray-500">
                                            ไม่มีรายการสินค้า
                                        </div>
                                    @endforelse
                                </div>
                            </div>
                        @endif
                    </div>
                @endforeach
            </div>

            <div>
                {{ $orders->links() }}
            </div>
        @else
            <div class="bg-white rounded-lg border border-gray-200 shadow-sm p-5 text-center text-sm text-gray-500">
                ยังไม่มีรายการออเดอร์ที่บันทึกไว้
            </div>
        @endif
    </div>
</div>

