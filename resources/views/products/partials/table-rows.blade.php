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

