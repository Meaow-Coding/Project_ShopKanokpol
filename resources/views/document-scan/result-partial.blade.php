<div class="max-w-6xl mx-auto">
    <div class="mb-4">
        <button
            onclick="document.getElementById('documentScanResult').innerHTML = ''; document.getElementById('documentScanForm').reset(); document.getElementById('documentScanForm').style.display = 'block';"
            class="text-blue-600 hover:text-blue-800 font-medium"
        >
            ← อัพโหลดใหม่
        </button>
    </div>
    <div class="bg-white shadow-lg rounded-xl p-6 mb-6">
        <h1 class="text-3xl font-bold text-gray-900 mb-6">ผลการแสกนเอกสาร</h1>

        @if (count($matchedProducts) > 0)
            <div class="overflow-x-auto">
                <table class="min-w-full divide-y divide-gray-200">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                บาร์โค้ด
                            </th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                ชื่อสินค้า
                            </th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                จำนวน
                            </th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                ราคาต่อหน่วย
                            </th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                รวม
                            </th>
                        </tr>
                    </thead>
                    <tbody class="bg-white divide-y divide-gray-200">
                        @foreach ($matchedProducts as $product)
                            <tr class="hover:bg-gray-50">
                                <td class="px-6 py-4 whitespace-nowrap">
                                    <span class="text-sm font-mono font-semibold text-gray-900">
                                        {{ $product['barcode'] }}
                                    </span>
                                </td>
                                <td class="px-6 py-4">
                                    <div class="text-sm font-medium text-gray-900">{{ $product['name'] }}</div>
                                    @if ($product['original_name'] !== $product['name'])
                                        <div class="text-xs text-gray-500">(แสกนได้: {{ $product['original_name'] }})</div>
                                    @endif
                                </td>
                                <td class="px-6 py-4 whitespace-nowrap">
                                    <span class="text-sm text-gray-900">{{ number_format($product['quantity'], 0) }}</span>
                                </td>
                                <td class="px-6 py-4 whitespace-nowrap">
                                    <span class="text-sm text-gray-900">{{ number_format($product['price'], 2) }} ฿</span>
                                </td>
                                <td class="px-6 py-4 whitespace-nowrap">
                                    <span class="text-sm font-semibold text-gray-900">
                                        {{ number_format($product['total'], 2) }} ฿
                                    </span>
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                    <tfoot class="bg-gray-50">
                        <tr>
                            <td colspan="4" class="px-6 py-4 text-right text-sm font-medium text-gray-700">
                                รวมทั้งหมด:
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <span class="text-lg font-bold text-gray-900">
                                    {{ number_format(collect($matchedProducts)->sum('total'), 2) }} ฿
                                </span>
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        @else
            <div class="text-center py-12">
                <p class="text-gray-500 text-lg">ไม่พบสินค้าที่ตรงกับข้อมูลในระบบ</p>
                <p class="text-gray-400 text-sm mt-2">กรุณาตรวจสอบว่าชื่อสินค้าในเอกสารตรงกับชื่อสินค้าในระบบ</p>
            </div>
        @endif
    </div>

    @if (isset($originalData) && config('app.debug'))
        <div class="bg-gray-50 rounded-xl p-6">
            <h2 class="text-xl font-semibold text-gray-900 mb-4">ข้อมูลดิบจาก AI (Debug Mode)</h2>
            <pre class="bg-white p-4 rounded-lg overflow-x-auto text-xs">{{ json_encode($originalData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) }}</pre>
        </div>
    @endif
</div>

