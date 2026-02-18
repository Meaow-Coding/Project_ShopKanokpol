<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\Order;
use App\Models\OrderItem;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\DocumentScanController;
use App\Http\Controllers\Auth\LoginController;

// Test route for Inertia
Route::get('/welcome', function () {
    return Inertia::render('Welcome');
})->name('welcome');

Route::get('/', function () {
    return Inertia::render('ProductSelect');
})->name('product.select');

// Authentication Routes
Route::get('/login', function () {
    return redirect('/');
})->name('login');
Route::post('/login', [LoginController::class, 'login'])->name('login.post');
Route::post('/logout', [LoginController::class, 'logout'])->name('logout');
Route::get('/logout', [LoginController::class, 'logout'])->name('logout.get');

Route::get('/orders', function () {
    return Inertia::render('Orders/Index');
})->name('orders.index');

// Document Scan Routes
Route::get('/document-scan', [DocumentScanController::class, 'index'])->name('document-scan.index');
Route::post('/document-scan/scan', [DocumentScanController::class, 'scan'])->name('document-scan.scan');
Route::post('/document-scan/google-vision/scan', [DocumentScanController::class, 'scanGoogleVision'])->name('document-scan.google-vision.scan');
Route::post('/document-scan/google-vision/parse-match', [DocumentScanController::class, 'parseAndMatchGoogleVision'])->name('document-scan.google-vision.parse-match');
Route::post('/document-scan/gemini/match', [DocumentScanController::class, 'matchGeminiJson'])->name('document-scan.gemini.match');

Route::get('/orders/{order}/download', \App\Http\Controllers\OrderDownloadController::class)
    ->name('orders.download');

Route::get('/orders/{order}/edit', function (Order $order) {
    return view('order-edit', ['order' => $order]);
})->name('orders.edit');

// API Routes
Route::prefix('api')->group(function () {
    // CSRF Token Refresh (ไม่ต้องใช้ CSRF token เพราะเป็น GET request)
    Route::get('csrf-refresh', function () {
        // เพียงแค่เข้าถึง route นี้ก็จะ refresh session และ CSRF token อัตโนมัติ
        return response()->json([
            'success' => true,
            'csrf_token' => csrf_token(),
            'message' => 'CSRF token refreshed'
        ]);
    })->name('api.csrf-refresh');
    
    Route::get('products/all', [\App\Http\Controllers\Api\ProductApiController::class, 'all'])->name('api.products.all');
    Route::get('products/search', [\App\Http\Controllers\Api\ProductApiController::class, 'search'])->name('api.products.search');
    Route::get('products/all', [\App\Http\Controllers\Api\ProductApiController::class, 'all'])->name('api.products.all');
    Route::post('products/by-ids', [\App\Http\Controllers\Api\ProductApiController::class, 'getByIds'])->name('api.products.by-ids');
    Route::get('orders', [\App\Http\Controllers\Api\OrderApiController::class, 'index'])->name('api.orders.index');
    Route::get('orders/next-bill-number', [\App\Http\Controllers\Api\OrderApiController::class, 'nextBillNumber'])->name('api.orders.next-bill-number');
    Route::get('orders/{orderId}', [\App\Http\Controllers\Api\OrderApiController::class, 'show'])->name('api.orders.show');
    // รายชื่อลูกค้าให้หน้าเลือกสินค้าโหลดได้โดยไม่ต้องล็อกอิน (ค้นหา client-side)
    Route::get('customers', [\App\Http\Controllers\Api\CustomerApiController::class, 'index'])->name('api.customers.list');
    Route::get('bill-types', [\App\Http\Controllers\Api\BillTypeApiController::class, 'index'])->name('api.bill-types.list');
    Route::post('orders', [\App\Http\Controllers\Api\OrderApiController::class, 'store'])->name('api.orders.store');
    Route::put('orders/{orderId}', [\App\Http\Controllers\Api\OrderApiController::class, 'update'])->name('api.orders.update');
    Route::delete('orders/{orderId}', [\App\Http\Controllers\Api\OrderApiController::class, 'destroy'])->name('api.orders.destroy');

    // API งานปริ้นบิล (ใช้ path prefix เดายาก — ดู config api.print_path_prefix)
    Route::prefix(config('api.print_path_prefix'))->group(function () {
        // เรียกจากเว็บ (ไม่ต้อง Basic Auth)
        Route::get('print/status', [\App\Http\Controllers\Api\PrintJobApiController::class, 'printStatus'])->name('api.print.status');
        Route::post('orders/{orderId}/print-bill', [\App\Http\Controllers\Api\OrderApiController::class, 'printBill'])->name('api.orders.print-bill');

        // สำหรับ Desktop UI — ต้องส่ง HTTP Basic Auth (user/pass ดู config api.print_desktop_*)
        Route::middleware(\App\Http\Middleware\AuthenticatePrintDesktop::class)->group(function () {
            Route::get('print-jobs/pending', [\App\Http\Controllers\Api\PrintJobApiController::class, 'pendingJobs'])->name('api.print-jobs.pending');
            Route::get('print-jobs/{id}/file', [\App\Http\Controllers\Api\PrintJobApiController::class, 'getJobFile'])->name('api.print-jobs.file');
            Route::post('print-jobs/{id}/mark-pulled', [\App\Http\Controllers\Api\PrintJobApiController::class, 'markPulled'])->name('api.print-jobs.mark-pulled');
        });
    });

    // ปริ้นเสร็จแล้ว: อัปเดตสถานะรายการเป็น 4 และอัปเดตไฟล์ .txt ให้สถานะเป็น 4
    Route::post('orders/{orderId}/print-done', function (Request $request, string $orderId) {
        try {
            $order = Order::find($orderId);
            if (!$order) {
                return response()->json(['success' => false, 'message' => 'ไม่พบออเดอร์'], 404);
            }

            OrderItem::where('order_id', $orderId)->update(['status' => OrderItem::STATUS_PRINTED]);

            $dir = storage_path('app/websocket-test');
            $filename = 'order_' . $orderId . '_print.txt';
            $fullPath = $dir . DIRECTORY_SEPARATOR . $filename;

            if (is_file($fullPath)) {
                $content = file_get_contents($fullPath);
                $lines = explode("\n", $content);
                $out = [];
                foreach ($lines as $line) {
                    if (strpos($line, 'ORDER_ID:') === 0) {
                        $out[] = $line;
                    } else {
                        $parts = explode("\t", $line);
                        if (count($parts) >= 3) {
                            $parts[2] = '4';
                            $out[] = implode("\t", $parts);
                        } else {
                            $out[] = $line;
                        }
                    }
                }
                file_put_contents($fullPath, implode("\n", $out));
            }

            return response()->json([
                'success' => true,
                'message' => 'อัปเดตสถานะปริ้นเสร็จแล้ว',
            ]);
        } catch (\Throwable $e) {
            \Log::error('Print done failed: ' . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'success' => false,
                'message' => 'อัปเดตไม่สำเร็จ: ' . $e->getMessage(),
            ], 500);
        }
    })->name('api.orders.print-done');

    // ทดสอบ WebSocket: ส่งไฟล์ .txt ไปที่ storage/app/websocket-test/ (path ตรงตามที่กำหนด)
    Route::post('websocket-test/send', function (Request $request) {
        try {
            $message = $request->input('message', 'ข้อความทดสอบ WebSocket');
            $filename = 'test_' . now()->format('Ymd_His') . '.txt';
            $dir = storage_path('app/websocket-test');
            $fullPath = $dir . DIRECTORY_SEPARATOR . $filename;

            // เช็คโฟลเดอร์ก่อน: ถ้ามีแล้วไม่สร้าง ถ้ามีก็ส่งไฟล์เลย
            if (!is_dir($dir)) {
                mkdir($dir, 0755, true);
            }
            file_put_contents($fullPath, $message);

            return response()->json([
                'success' => true,
                'message' => 'บันทึกไฟล์ทดสอบเรียบร้อย',
                'file' => $filename,
                'path' => 'storage/app/websocket-test/' . $filename,
                'full_path' => $fullPath,
            ]);
        } catch (\Throwable $e) {
            \Log::error('WebSocket test write failed: ' . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'success' => false,
                'message' => 'เขียนไฟล์ไม่สำเร็จ: ' . $e->getMessage(),
            ], 500);
        }
    })->name('api.websocket-test.send');
});

// Admin Dashboard (Protected by Auth)
Route::middleware('auth')->group(function () {
    Route::get('/admin/dashboard', function (Request $request) {
        // Calculate Stats
        $stats = [
            'products_count' => \App\Models\Product::count(),
        ];

        return Inertia::render('Admin/Dashboard', [
            'stats' => $stats
        ]);
    })->name('admin.dashboard');

    // Product Management Routes
    Route::resource('products', ProductController::class);
    Route::post('products/{product}/toggle-status', [ProductController::class, 'toggleStatus'])->name('products.toggle-status');
    Route::get('products-search', [ProductController::class, 'search'])->name('products.search');

    // ลูกค้า (รายชื่อลูกค้า - ค้นหา แยกคำ สลับที่ ได้, เพิ่ม/ลบ/แก้ไข, import .xlsx, ลบทั้งหมด*)
    Route::get('/admin/customers', [\App\Http\Controllers\CustomerController::class, 'index'])->name('admin.customers.index');
    Route::get('/api/customers', [\App\Http\Controllers\Api\CustomerApiController::class, 'index'])->name('api.customers.index');
    Route::post('/api/customers', [\App\Http\Controllers\Api\CustomerApiController::class, 'store'])->name('api.customers.store');
    Route::put('/api/customers/{id}', [\App\Http\Controllers\Api\CustomerApiController::class, 'update'])->name('api.customers.update');
    Route::delete('/api/customers/{id}', [\App\Http\Controllers\Api\CustomerApiController::class, 'destroy'])->name('api.customers.destroy');
    Route::post('/api/customers/import', [\App\Http\Controllers\Api\CustomerApiController::class, 'import'])->name('api.customers.import');
    Route::post('/api/customers/delete-all', [\App\Http\Controllers\Api\CustomerApiController::class, 'deleteAll'])->name('api.customers.delete-all');

    // FRM Editor Routes
    Route::get('/admin/frm-editor', [\App\Http\Controllers\FrmEditorController::class, 'index'])->name('admin.frm-editor');
    // FRM Editor (ใหม่) - ปิดชั่วคราว (unactive)
    // Route::get('/admin/frm-editor-new', fn () => \Inertia\Inertia::render('Admin/FrmEditorNewPage'))->name('admin.frm-editor-new');
    Route::post('/admin/frm-editor/parse', [\App\Http\Controllers\FrmEditorController::class, 'parse'])->name('admin.frm-editor.parse');
    Route::post('/admin/frm-editor/save', [\App\Http\Controllers\FrmEditorController::class, 'save'])->name('admin.frm-editor.save');
    Route::post('/admin/frm-editor/save-as', [\App\Http\Controllers\FrmEditorController::class, 'saveAs'])->name('admin.frm-editor.save-as');
    Route::post('/admin/frm-editor/save-over-original', [\App\Http\Controllers\FrmEditorController::class, 'saveOverOriginal'])->name('admin.frm-editor.save-over-original');
    Route::get('/admin/frm-editor/conditions', [\App\Http\Controllers\FrmEditorController::class, 'getExistingConditions'])->name('admin.frm-editor.conditions');
    Route::post('/admin/frm-editor/scan-conditions', [\App\Http\Controllers\FrmEditorController::class, 'scanAndSaveConditions'])->name('admin.frm-editor.scan-conditions');

    // Database Management Routes
    Route::get('/admin/database-management', [\App\Http\Controllers\DatabaseManagementController::class, 'index'])->name('database-management.index');
    Route::post('/admin/database-management/preview-excel', [\App\Http\Controllers\DatabaseManagementController::class, 'previewExcel'])->name('database-management.preview-excel');
    Route::post('/admin/database-management/import-products', [\App\Http\Controllers\DatabaseManagementController::class, 'importProducts'])->name('database-management.import-products');
    Route::post('/admin/database-management/backup-product', [\App\Http\Controllers\DatabaseManagementController::class, 'backupProductTable'])->name('database-management.backup-product');
    Route::post('/admin/database-management/backup-full', [\App\Http\Controllers\DatabaseManagementController::class, 'backupFullDatabase'])->name('database-management.backup-full');
    Route::get('/admin/database-management/download-backup/{file}', [\App\Http\Controllers\DatabaseManagementController::class, 'downloadBackup'])->name('database-management.download-backup');

    // AI Control Routes
    Route::get('/admin/ai-control', [\App\Http\Controllers\AiControlController::class, 'index'])->name('ai-control.index');
    Route::post('/admin/ai-control/save-prompt', [\App\Http\Controllers\AiControlController::class, 'savePrompt'])->name('ai-control.save-prompt');
    Route::post('/admin/ai-control/reset-prompt', [\App\Http\Controllers\AiControlController::class, 'resetPrompt'])->name('ai-control.reset-prompt');
    Route::post('/admin/ai-control/test-prompt', [\App\Http\Controllers\AiControlController::class, 'testPrompt'])->name('ai-control.test-prompt');
    Route::post('/admin/ai-control/match-product', [\App\Http\Controllers\AiControlController::class, 'matchProduct'])->name('ai-control.match-product');

    // จัดการ API และปลายทาง (เปิด/ปิด API, เปิด/ปิดการเชื่อมต่อเครื่องปริ้น)
    Route::get('/admin/api-management', [\App\Http\Controllers\Admin\ApiManagementController::class, 'index'])->name('admin.api-management.index');
    Route::post('/admin/api-management/toggle-api', [\App\Http\Controllers\Admin\ApiManagementController::class, 'toggleApi'])->name('admin.api-management.toggle-api');
    Route::post('/admin/api-management/toggle-client', [\App\Http\Controllers\Admin\ApiManagementController::class, 'toggleClient'])->name('admin.api-management.toggle-client');

    // รายการรอปริ้น (แสดงหลังล็อกอิน)
    Route::get('/admin/print-queue', [\App\Http\Controllers\Admin\ApiManagementController::class, 'printQueue'])->name('admin.print-queue');

    // จัดการประเภทบิล (เพิ่ม ลบ แก้ไข — ห้ามลบถ้ามีออเดอร์ใช้อยู่)
    Route::get('/admin/bill-types', [\App\Http\Controllers\Admin\BillTypeController::class, 'index'])->name('admin.bill-types.index');
    Route::post('/admin/bill-types', [\App\Http\Controllers\Admin\BillTypeController::class, 'store'])->name('admin.bill-types.store');
    Route::put('/admin/bill-types/{billType}', [\App\Http\Controllers\Admin\BillTypeController::class, 'update'])->name('admin.bill-types.update');
    Route::delete('/admin/bill-types/{billType}', [\App\Http\Controllers\Admin\BillTypeController::class, 'destroy'])->name('admin.bill-types.destroy');
});
