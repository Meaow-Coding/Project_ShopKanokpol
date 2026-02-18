<?php

namespace App\Http\Controllers;

use App\Services\GeminiService;
use App\Services\MatchingPromptService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class AiControlController extends Controller
{
    protected $geminiService;
    protected $matchingPromptService;
    protected $promptFilePath = 'ai/document-scan-prompt.txt';

    public function __construct(GeminiService $geminiService, MatchingPromptService $matchingPromptService)
    {
        $this->geminiService = $geminiService;
        $this->matchingPromptService = $matchingPromptService;
    }

    /**
     * แสดงหน้า AI Control
     */
    public function index()
    {
        $currentPrompt = $this->getCurrentPrompt();
        $defaultPrompt = $this->getDefaultPrompt();

        return Inertia::render('Admin/AiControl', [
            'currentPrompt' => $currentPrompt,
            'defaultPrompt' => $defaultPrompt,
        ]);
    }

    /**
     * ดึง prompt ปัจจุบัน
     */
    public function getCurrentPrompt()
    {
        if (Storage::disk('local')->exists($this->promptFilePath)) {
            return Storage::disk('local')->get($this->promptFilePath);
        }
        return $this->getDefaultPrompt();
    }

    /**
     * ดึง prompt เริ่มต้น
     */
    public function getDefaultPrompt()
    {
        return "กรุณาแสกนเอกสารนี้และแปลงเป็น JSON format ตามโครงสร้างนี้:
{
  \"items\": [
    {
      \"name\": \"ชื่อสินค้า\",
      \"quantity\": จำนวน,
      \"unit\": \"หน่วยสินค้า\"
    }
  ]
}

กรุณาแสกนข้อมูลทั้งหมดที่เห็นในเอกสารและแปลงเป็น JSON เท่านั้น ไม่ต้องใส่ข้อความอื่น";
    }

    /**
     * บันทึก prompt ใหม่
     */
    public function savePrompt(Request $request)
    {
        $request->validate([
            'prompt' => 'required|string|max:10000',
        ]);

        try {
            Storage::disk('local')->put($this->promptFilePath, $request->input('prompt'));
            
            return response()->json([
                'success' => true,
                'message' => 'บันทึก prompt สำเร็จ',
            ]);
        } catch (\Exception $e) {
            Log::error('Save Prompt Error', [
                'message' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาด: ' . $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Reset prompt เป็นค่า default
     */
    public function resetPrompt()
    {
        try {
            if (Storage::disk('local')->exists($this->promptFilePath)) {
                Storage::disk('local')->delete($this->promptFilePath);
            }

            return response()->json([
                'success' => true,
                'message' => 'รีเซ็ต prompt เป็นค่าเริ่มต้นสำเร็จ',
                'prompt' => $this->getDefaultPrompt(),
            ]);
        } catch (\Exception $e) {
            Log::error('Reset Prompt Error', [
                'message' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาด: ' . $e->getMessage(),
            ], 422);
        }
    }

    /**
     * ทดสอบ prompt ด้วยรูปภาพ
     */
    public function testPrompt(Request $request)
    {
        $request->validate([
            'prompt' => 'required|string|max:10000',
            'image' => 'required|image|mimes:jpeg,png,jpg,gif|max:10240', // 10MB max
        ]);

        try {
            $prompt = $request->input('prompt');
            $image = $request->file('image');
            
            // อัพโหลดและแปลงรูปภาพ
            $imagePath = $image->storeAs('uploads', uniqid() . '.' . $image->getClientOriginalExtension(), 'public');
            $imageData = file_get_contents(storage_path('app/public/' . $imagePath));
            $base64Image = base64_encode($imageData);
            $mimeType = $image->getMimeType();

            // ส่ง prompt ไปยัง Gemini
            $response = $this->geminiService->sendCustomPrompt($prompt, $base64Image, $mimeType);
            
            // ลบไฟล์ชั่วคราว
            Storage::disk('public')->delete($imagePath);

            return response()->json([
                'success' => true,
                'response' => $response,
            ]);

        } catch (\Exception $e) {
            Log::error('Test Prompt Error', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาด: ' . $e->getMessage(),
            ], 422);
        }
    }

    /**
     * จับคู่สินค้าเดียวด้วย AI (ใช้ Pre-filter แล้ว)
     */
    public function matchProduct(Request $request)
    {
        $request->validate([
            'scanned_item' => 'required|string',
            'filtered_products' => 'required|string',
        ]);

        try {
            $scannedItem = json_decode($request->input('scanned_item'), true);
            $filteredProducts = json_decode($request->input('filtered_products'), true);

            if (!$scannedItem || !$filteredProducts || !is_array($filteredProducts)) {
                throw new \Exception('ข้อมูลไม่ถูกต้อง');
            }

            // ส่งให้ AI จับคู่
            $matchedItems = $this->matchingPromptService->matchProductsWithAI(
                [$scannedItem],
                $filteredProducts
            );

            if (empty($matchedItems)) {
                return response()->json([
                    'success' => false,
                    'message' => 'ไม่พบสินค้าที่ตรงกัน',
                ]);
            }

            // หา product ที่ matched
            $matchedItem = $matchedItems[0];
            $product = collect($filteredProducts)->firstWhere('id', $matchedItem['product_id']);

            return response()->json([
                'success' => true,
                'matched_item' => [
                    'product_id' => $matchedItem['product_id'],
                    'barcode' => $matchedItem['barcode'] ?? $product['code'] ?? '',
                    'matched_name' => $matchedItem['matched_name'] ?? $product['name'] ?? '',
                    'matched_unit' => $matchedItem['matched_unit'] ?? $product['unit'] ?? '',
                    'price' => $product['price'] ?? 0,
                    'confidence' => $matchedItem['confidence'] ?? 0,
                    'matching_reason' => $matchedItem['matching_reason'] ?? '',
                ],
            ]);

        } catch (\Exception $e) {
            Log::error('Match Product Error', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาด: ' . $e->getMessage(),
            ], 422);
        }
    }
}

