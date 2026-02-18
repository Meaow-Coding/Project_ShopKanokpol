<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiSetting;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PrintJob;
use App\Models\Product;
use App\Models\Vat;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class OrderApiController extends Controller
{
    /**
     * คืนเลขที่บิลถัดไป (รันอัตโนมัติ) สำหรับสร้างออเดอร์ใหม่
     */
    public function nextBillNumber()
    {
        $maxId = Order::whereRaw("id REGEXP '^[0-9]+$'")
            ->orderByRaw('CAST(id AS UNSIGNED) DESC')
            ->value('id');
        $next = $maxId ? ((int) $maxId + 1) : 1;
        $nextId = str_pad((string) $next, 7, '0', STR_PAD_LEFT);
        return response()->json(['next_id' => $nextId]);
    }

    public function index(Request $request)
    {
        $orders = Order::with(['items.product'])
            ->when(
                trim($request->input('search', '')) !== '',
                function ($query) use ($request) {
                    $keywords = preg_split('/\s+/', trim($request->input('search', '')), -1, PREG_SPLIT_NO_EMPTY);

                    foreach ($keywords as $keyword) {
                        $query->where(function ($subQuery) use ($keyword) {
                            $subQuery->where('id', 'like', '%' . $keyword . '%')
                                ->orWhere('customer_name', 'like', '%' . $keyword . '%')
                                ->orWhereHas('items', function ($itemQuery) use ($keyword) {
                                    $itemQuery->where('product_name', 'like', '%' . $keyword . '%');
                                });
                        });
                    }
                }
            )
            ->when(
                !empty($request->input('dateFrom')),
                function ($query) use ($request) {
                    $query->whereDate('created_at', '>=', $request->input('dateFrom'));
                }
            )
            ->when(
                !empty($request->input('dateTo')),
                function ($query) use ($request) {
                    $query->whereDate('created_at', '<=', $request->input('dateTo'));
                }
            )
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(10);

        return response()->json([
            'orders' => $orders->map(function ($order) {
                $totalQuantity = $order->items->sum('quantity');
                $totalAmount = $order->items->sum(function ($item) {
                    return ($item->product->price ?? 0) * $item->quantity;
                });

                $itemStatuses = $order->items->pluck('status')->filter()->values();
                $orderStatus = $itemStatuses->isEmpty() ? 1 : (int) $itemStatuses->max();
                $statusLabels = [
                    1 => 'บันทึกแล้ว',
                    2 => 'รอปริ้น',
                    3 => 'กำลังพิมพ์',
                    4 => 'ปริ้นเสร็จแล้ว',
                ];

                return [
                    'id' => $order->id,
                    'customer_name' => $order->customer_name,
                    'created_at' => $order->created_at->format('d/m/Y H:i'),
                    'items_count' => $order->items->count(),
                    'total_quantity' => $totalQuantity,
                    'total_amount' => $totalAmount,
                    'order_status' => $orderStatus,
                    'order_status_label' => $statusLabels[$orderStatus] ?? 'บันทึกแล้ว',
                    'items' => $order->items->map(function ($item) use ($statusLabels) {
                        $unitPrice = $item->product->price ?? 0;
                        $lineTotal = $unitPrice * $item->quantity;
                        $status = (int) ($item->status ?? 1);
                        return [
                            'product_name' => $item->product_name,
                            'quantity' => $item->quantity,
                            'unit' => $item->product->unit ?? '',
                            'unit_price' => $unitPrice,
                            'line_total' => $lineTotal,
                            'status' => $status,
                            'status_label' => $statusLabels[$status] ?? 'บันทึกแล้ว',
                        ];
                    }),
                ];
            }),
            'pagination' => [
                'current_page' => $orders->currentPage(),
                'last_page' => $orders->lastPage(),
                'per_page' => $orders->perPage(),
                'total' => $orders->total(),
            ],
        ]);
    }

    public function show($orderId)
    {
        $order = Order::with(['items.product', 'vat', 'billType'])->find($orderId);
        
        if (!$order) {
            return response()->json(['error' => 'Order not found'], 404);
        }

        $vatType = $order->vat ? (int) $order->vat->vat_type : 1;

        return response()->json([
            'order' => [
                'id' => $order->id,
                'customer_id' => $order->customer_id,
                'customer_name' => $order->customer_name,
                'bill_type_id' => $order->bill_type_id,
                'vat_type' => $vatType,
                'items' => $order->items->map(function ($item) {
                    return [
                        'product_id' => $item->product_id,
                        'quantity' => $item->quantity,
                    ];
                }),
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'id' => 'nullable|string|max:50|unique:orders,id',
            'customer_id' => 'nullable|integer|exists:customers,id',
            'customer_name' => 'nullable|string|max:255',
            'bill_type_id' => 'nullable|integer|exists:bill_types,id',
            'vat_type' => 'nullable|integer|in:1,2,3',
            'selected_products' => 'required|array|min:1',
            'selected_products.*' => 'exists:product,id',
            'quantities' => 'required|array',
            'quantities.*' => 'integer|min:1',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $requestId = trim((string) $request->input('id', ''));
        if ($requestId !== '' && !Order::where('id', $requestId)->exists()) {
            $orderId = $requestId;
        } else {
            $maxId = Order::whereRaw("id REGEXP '^[0-9]+$'")
                ->orderByRaw('CAST(id AS UNSIGNED) DESC')
                ->value('id');
            $next = $maxId ? ((int) $maxId + 1) : 1;
            $orderId = str_pad((string) $next, 7, '0', STR_PAD_LEFT);
        }

        $customerId = $request->input('customer_id');
        $customerName = $request->input('customer_name', 'ลูกค้าทั่วไป');
        $billTypeId = $request->input('bill_type_id');
        if (!$billTypeId) {
            $first = \App\Models\BillType::orderBy('sort_order')->orderBy('id')->first();
            $billTypeId = $first?->id;
        }
        $vatType = (int) $request->input('vat_type', 1);
        if (!in_array($vatType, [1, 2, 3], true)) {
            $vatType = 1;
        }

        $order = Order::create([
            'id' => $orderId,
            'customer_id' => $customerId,
            'customer_name' => $customerName,
            'bill_type_id' => $billTypeId,
        ]);

        $lineNo = 1;
        $orderTotal = 0;
        foreach ($request->input('selected_products', []) as $productId) {
            $product = Product::find($productId);
            if ($product) {
                $qty = (int) $request->input('quantities.' . $productId, 1);
                OrderItem::create([
                    'order_id' => $order->id,
                    'line_no' => $lineNo++,
                    'product_id' => $productId,
                    'product_name' => $product->name,
                    'quantity' => $qty,
                ]);
                $orderTotal += ($product->price ?? 0) * $qty;
            }
        }

        $calculated = Vat::calculateFromOrderTotal((float) $orderTotal, $vatType);
        Vat::create([
            'order_id' => $order->id,
            'vat_type' => $vatType,
            'vat_rate' => 7,
            'amount_exclude_vat' => $calculated['amount_exclude_vat'],
            'vat_amount' => $calculated['vat_amount'],
            'amount_include_vat' => $calculated['amount_include_vat'],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'บันทึกออเดอร์สำเร็จ: ' . $orderId,
            'order_id' => $orderId,
        ]);
    }

    public function update(Request $request, $orderId)
    {
        $order = Order::find($orderId);
        
        if (!$order) {
            return response()->json(['error' => 'Order not found'], 404);
        }

        $validator = Validator::make($request->all(), [
            'id' => 'nullable|string|max:50|unique:orders,id,' . $orderId,
            'customer_id' => 'nullable|integer|exists:customers,id',
            'customer_name' => 'nullable|string|max:255',
            'bill_type_id' => 'nullable|integer|exists:bill_types,id',
            'vat_type' => 'nullable|integer|in:1,2,3',
            'selected_products' => 'required|array|min:1',
            'selected_products.*' => 'exists:product,id',
            'quantities' => 'required|array',
            'quantities.*' => 'integer|min:1',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $newOrderId = trim((string) $request->input('id', ''));
        if ($newOrderId !== '' && $newOrderId !== $orderId) {
            OrderItem::where('order_id', $orderId)->update(['order_id' => $newOrderId]);
            Vat::where('order_id', $orderId)->update(['order_id' => $newOrderId]);
            PrintJob::where('order_id', $orderId)->update(['order_id' => $newOrderId]);
            Order::where('id', $orderId)->update(['id' => $newOrderId]);
            $order = Order::find($newOrderId);
            $orderId = $newOrderId;
        }

        $customerId = $request->input('customer_id');
        $customerName = $request->input('customer_name', 'ลูกค้าทั่วไป');
        $billTypeId = $request->input('bill_type_id');
        $vatType = (int) $request->input('vat_type', 1);
        if (!in_array($vatType, [1, 2, 3], true)) {
            $vatType = 1;
        }

        $order->update([
            'customer_id' => $customerId,
            'customer_name' => $customerName,
            'bill_type_id' => $billTypeId,
        ]);

        $order->items()->delete();

        $lineNo = 1;
        $orderTotal = 0;
        foreach ($request->input('selected_products', []) as $productId) {
            $product = Product::find($productId);
            if ($product) {
                $qty = (int) $request->input('quantities.' . $productId, 1);
                OrderItem::create([
                    'order_id' => $order->id,
                    'line_no' => $lineNo++,
                    'product_id' => $productId,
                    'product_name' => $product->name,
                    'quantity' => $qty,
                ]);
                $orderTotal += ($product->price ?? 0) * $qty;
            }
        }

        $calculated = Vat::calculateFromOrderTotal((float) $orderTotal, $vatType);
        $order->vat()->updateOrCreate(
            ['order_id' => $order->id],
            [
                'vat_type' => $vatType,
                'vat_rate' => 7,
                'amount_exclude_vat' => $calculated['amount_exclude_vat'],
                'vat_amount' => $calculated['vat_amount'],
                'amount_include_vat' => $calculated['amount_include_vat'],
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'อัพเดทออเดอร์สำเร็จ: ' . $orderId,
            'order_id' => $orderId,
        ]);
    }

    public function destroy($orderId)
    {
        $order = Order::find($orderId);
        
        if (!$order) {
            return response()->json(['error' => 'Order not found'], 404);
        }

        // ลบ order items ก่อน (cascade delete)
        $order->items()->delete();
        
        // ลบ order
        $order->delete();

        return response()->json([
            'success' => true,
            'message' => 'ลบออเดอร์สำเร็จ: ' . $orderId,
        ]);
    }

    /**
     * ส่งปริ้นบิล: ตรวจสอบ API เปิดอยู่แล้วสร้าง PrintJob + เขียนไฟล์
     */
    public function printBill(Request $request, string $orderId)
    {
        if (!ApiSetting::isEnabled(config('api.print_bill_key'))) {
            return response()->json([
                'success' => false,
                'message' => 'ฟีเจอร์ส่งปริ้นบิลถูกปิดอยู่ กรุณาเปิดจากหน้า จัดการ API',
            ], 403);
        }

        $order = Order::with(['items.product', 'billType'])->find($orderId);
        if (!$order) {
            return response()->json(['success' => false, 'message' => 'ไม่พบออเดอร์'], 404);
        }

        $totalAmount = $order->items->sum(fn ($item) => ($item->product->price ?? 0) * $item->quantity);
        $billTypeCode = $order->billType ? $order->billType->code : 'B01';

        PrintJob::create([
            'order_id' => $order->id,
            'bill_type' => $billTypeCode,
            'customer_name' => $order->customer_name,
            'total_amount' => $totalAmount,
            'status' => PrintJob::STATUS_PENDING,
        ]);

        $dir = storage_path('app/websocket-test');
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        // รูปแบบ .txt สำหรับส่งไปยังเครื่อง CLI: ORDER_ID, CUSTOMER, BILL_TYPE, TOTAL, STATUS (พร้อม), แล้วตามด้วยรายการ รหัสสินค้า\tจำนวน\tสถานะ
        $lines = [
            'ORDER_ID:' . $order->id,
            'CUSTOMER:' . ($order->customer_name ?? ''),
            'BILL_TYPE:' . $billTypeCode,
            'TOTAL:' . number_format($totalAmount, 2, '.', ''),
            'STATUS:พร้อม',
            '---',
        ];
        $itemStatus = 4;
        foreach ($order->items as $item) {
            $barcode = $item->product ? $item->product->code : '';
            $lines[] = $barcode . "\t" . $item->quantity . "\t" . $itemStatus;
        }
        $content = implode("\n", $lines);
        $filename = 'order_' . $order->id . '_print.txt';
        file_put_contents($dir . DIRECTORY_SEPARATOR . $filename, $content);

        OrderItem::where('order_id', $order->id)->update(['status' => OrderItem::STATUS_PRINTED]);

        return response()->json([
            'success' => true,
            'message' => 'ส่งปริ้นบิลเรียบร้อย',
            'file' => $filename,
        ]);
    }
}
