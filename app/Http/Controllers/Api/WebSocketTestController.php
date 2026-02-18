<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class WebSocketTestController extends Controller
{
    /**
     * รับข้อความทดสอบจาก webapp แล้วบันทึกเป็นไฟล์ .txt ใน storage/app/websocket-test/
     */
    public function send(Request $request)
    {
        $message = $request->input('message', 'ข้อความทดสอบ WebSocket');

        $filename = 'test_' . now()->format('Ymd_His') . '.txt';
        $path = 'websocket-test/' . $filename;

        Storage::disk('local')->put($path, $message);

        return response()->json([
            'success' => true,
            'message' => 'บันทึกไฟล์ทดสอบเรียบร้อย',
            'file' => $filename,
            'path' => 'storage/app/websocket-test/' . $filename,
        ]);
    }
}
