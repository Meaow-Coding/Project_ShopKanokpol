<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiSetting;
use App\Models\PrintClient;
use App\Models\PrintJob;
use Illuminate\Http\Request;

class PrintJobApiController extends Controller
{
    /**
     * สถานะเปิดใช้ API ปริ้นบิล (สำหรับปุ่มส่งปริ้นที่หน้าออเดอร์)
     */
    public function printStatus()
    {
        return response()->json([
            'enabled' => ApiSetting::isEnabled(config('api.print_bill_key')),
        ]);
    }

    /**
     * ลงทะเบียน/อัปเดต client และดึงรายการงานปริ้น
     * ถ้า client ถูกปิดจากเว็บ (is_allowed=false) จะไม่ส่งข้อมูลกลับ
     */
    public function pendingJobs(Request $request)
    {
        $identifier = $request->header('X-Client-Identifier') ?? $request->input('client_identifier');
        if (!$identifier) {
            return response()->json(['success' => false, 'message' => 'ต้องการ X-Client-Identifier หรือ client_identifier'], 400);
        }

        $client = PrintClient::where('client_identifier', $identifier)->first();
        if (!$client) {
            $client = PrintClient::create([
                'name' => $identifier,
                'client_identifier' => $identifier,
                'is_allowed' => true,
                'first_connected_at' => now(),
                'last_seen_at' => now(),
            ]);
        } else {
            $client->update(['last_seen_at' => now()]);
        }

        if (!$client->is_allowed) {
            return response()->json(['success' => true, 'jobs' => [], 'message' => 'การเชื่อมต่อถูกปิดจากเว็บ']);
        }

        $query = PrintJob::query()->orderBy('created_at', 'desc');
        if ($request->has('from_date')) {
            $query->whereDate('created_at', '>=', $request->from_date);
        }
        if ($request->has('to_date')) {
            $query->whereDate('created_at', '<=', $request->to_date);
        }
        $jobs = $query->limit(200)->get();

        return response()->json([
            'success' => true,
            'jobs' => $jobs->map(fn ($j) => [
                'id' => $j->id,
                'order_id' => $j->order_id,
                'bill_type' => $j->bill_type,
                'customer_name' => $j->customer_name,
                'total_amount' => (float) $j->total_amount,
                'status' => $j->status,
                'pulled_at' => $j->pulled_at?->toIso8601String(),
                'created_at' => $j->created_at->toIso8601String(),
            ]),
        ]);
    }

    /**
     * ทำเครื่องหมายว่าดึงแล้ว (ดึงซ้ำได้ แต่แสดงสถานะดึงแล้ว)
     */
    public function markPulled(Request $request, int $id)
    {
        $job = PrintJob::find($id);
        if (!$job) {
            return response()->json(['success' => false, 'message' => 'ไม่พบงาน'], 404);
        }
        $job->update([
            'status' => PrintJob::STATUS_PULLED,
            'pulled_at' => now(),
        ]);
        return response()->json(['success' => true, 'job' => $job->fresh()]);
    }

    /**
     * ดึงเนื้อหาไฟล์ .txt และข้อมูลสำหรับแสดงที่เครื่อง CLI
     * คืน: รหัสสินค้า (items), ราคารวม, สถานะ (พร้อม/ดึงแล้ว), content (.txt เต็ม)
     * ต้องส่ง HTTP Basic Auth (user/pass ตาม config print_desktop_*)
     */
    public function getJobFile(int $id)
    {
        $job = PrintJob::with(['order.items.product'])->find($id);
        if (!$job) {
            return response()->json(['success' => false, 'message' => 'ไม่พบงาน'], 404);
        }

        $filename = 'order_' . $job->order_id . '_print.txt';
        $dir = storage_path('app/websocket-test');
        $fullPath = $dir . DIRECTORY_SEPARATOR . $filename;

        $content = is_file($fullPath) ? file_get_contents($fullPath) : '';

        // สถานะสำหรับแสดงที่ CLI: พร้อม (default) หรือ ดึงแล้ว
        $statusLabel = $job->status === PrintJob::STATUS_PULLED ? 'ดึงแล้ว' : 'พร้อม';

        // รายการสินค้า สำหรับแสดงรหัสสินค้า ที่เครื่อง CLI
        $items = [];
        if ($job->relationLoaded('order') && $job->order) {
            foreach ($job->order->items as $item) {
                $items[] = [
                    'product_code' => $item->product ? $item->product->code : '',
                    'quantity' => (int) $item->quantity,
                ];
            }
        }

        return response()->json([
            'success' => true,
            'job_id' => $job->id,
            'order_id' => $job->order_id,
            'customer_name' => $job->customer_name,
            'filename' => $filename,
            'content' => $content,
            'total_amount' => (float) $job->total_amount,
            'status' => $job->status,
            'status_label' => $statusLabel,
            'items' => $items,
        ]);
    }
}
