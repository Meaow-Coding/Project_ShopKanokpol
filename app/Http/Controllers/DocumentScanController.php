<?php

namespace App\Http\Controllers;

use App\Services\GeminiService;
use App\Services\GoogleVisionService;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class DocumentScanController extends Controller
{
    protected $geminiService;
    protected $googleVisionService;

    public function __construct(GeminiService $geminiService, GoogleVisionService $googleVisionService)
    {
        $this->geminiService = $geminiService;
        $this->googleVisionService = $googleVisionService;
    }

    public function index()
    {
        return view('document-scan.index');
    }

    public function scan(Request $request)
    {
        $request->validate([
            'image' => 'required|image|mimes:jpeg,png,jpg,gif|max:10240', // 10MB max
        ]);

        try {
            // อัพโหลดไฟล์
            $image = $request->file('image');
            $filename = Str::random(40) . '.' . $image->getClientOriginalExtension();
            $path = $image->storeAs('uploads', $filename, 'public');

            // อ่านไฟล์และแปลงเป็น base64
            $imagePath = storage_path('app/public/' . $path);
            $imageData = file_get_contents($imagePath);
            $base64Image = base64_encode($imageData);
            $mimeType = $image->getMimeType();

            // เรียกใช้ Gemini API เพื่อแสกนเอกสาร
            $scanResult = $this->geminiService->scanDocument($base64Image, $mimeType);

            // แปลงผลลัพธ์เป็น JSON
            $jsonData = json_decode($scanResult, true);

            // ลบไฟล์ชั่วคราว
            Storage::disk('public')->delete($path);

            // ถ้าเป็น AJAX request ให้ return JSON โดยตรง (ไม่ต้อง match products)
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'rawJson' => $scanResult, // JSON string จาก Gemini
                    'parsedJson' => $jsonData, // JSON ที่ parse แล้ว
                ]);
            }

            // สำหรับ non-AJAX request ยังใช้ view เดิม
            $matchedProducts = $this->matchProducts($jsonData ?? []);
            return view('document-scan.result', [
                'matchedProducts' => $matchedProducts,
                'originalData' => $jsonData,
            ]);

        } catch (\Exception $e) {
            // ถ้าเป็น AJAX request ให้ return JSON error
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'เกิดข้อผิดพลาด: ' . $e->getMessage(),
                ], 422);
            }
            
            return back()->withErrors(['error' => 'เกิดข้อผิดพลาด: ' . $e->getMessage()]);
        }
    }

    /**
     * เทียบชื่อสินค้าและแปลงเป็นบาร์โค้ด
     */
    protected function matchProducts($jsonData)
    {
        $matchedProducts = [];
        
        // ดึงข้อมูลสินค้าทั้งหมดจากฐานข้อมูล
        $products = Product::all();
        
        // วนลูปข้อมูลที่ได้จาก Gemini
        if (isset($jsonData['items']) && is_array($jsonData['items'])) {
            foreach ($jsonData['items'] as $item) {
                $itemName = $item['name'] ?? '';
                $quantity = $item['quantity'] ?? 0;
                $itemUnit = $item['unit'] ?? ''; // หน่วยสินค้าจากการแสกน

                // ค้นหาสินค้าที่ชื่อสอดคล้องกัน (ใช้ทั้งชื่อและหน่วย)
                $matchedProduct = $this->findMatchingProduct($itemName, $itemUnit, $products);

                if ($matchedProduct) {
                    // ใช้ราคาจากฐานข้อมูล ไม่ใช่ราคาจากการแสกน
                    $price = $matchedProduct->price;
                    $matchedProducts[] = [
                        'product_id' => $matchedProduct->id, // เพิ่ม product ID
                        'barcode' => $matchedProduct->code, // บาร์โค้ด = code ของสินค้า
                        'name' => $matchedProduct->name,
                        'unit' => $matchedProduct->unit, // หน่วยสินค้าจากฐานข้อมูล
                        'quantity' => $quantity,
                        'price' => $price, // ราคาจากฐานข้อมูล
                        'total' => $quantity * $price,
                        'original_name' => $itemName, // ชื่อที่แสกนได้
                        'original_unit' => $itemUnit, // หน่วยที่แสกนได้
                    ];
                }
            }
        }

        return $matchedProducts;
    }

    /**
     * ค้นหาสินค้าที่ชื่อสอดคล้องกัน (ใช้ทั้งชื่อและหน่วยสินค้า)
     */
    protected function findMatchingProduct($searchName, $searchUnit, $products)
    {
        $searchName = mb_strtolower(trim($searchName));
        $searchUnit = mb_strtolower(trim($searchUnit));
        
        foreach ($products as $product) {
            $productName = mb_strtolower(trim($product->name));
            $productUnit = mb_strtolower(trim($product->unit ?? ''));
            
            // ตรวจสอบว่าชื่อตรงกัน 100%
            if ($productName === $searchName) {
                // ถ้ามีหน่วย ให้ตรวจสอบหน่วยด้วย
                if (!empty($searchUnit) && !empty($productUnit)) {
                    if ($productUnit === $searchUnit) {
                        return $product; // ตรงกันทั้งชื่อและหน่วย
                    }
                } else {
                    return $product; // ตรงกันชื่อ (ไม่มีหน่วย)
                }
            }
            
            // ตรวจสอบว่าชื่อมีส่วนที่เหมือนกัน (ใช้ similar_text)
            $similarity = 0;
            similar_text($productName, $searchName, $similarity);
            
            if ($similarity > 70) { // ความคล้ายกันมากกว่า 70%
                // ถ้ามีหน่วย ให้ตรวจสอบหน่วยด้วย
                if (!empty($searchUnit) && !empty($productUnit)) {
                    if ($productUnit === $searchUnit) {
                        return $product; // ชื่อคล้ายกันและหน่วยตรงกัน
                    }
                } else {
                    return $product; // ชื่อคล้ายกัน (ไม่มีหน่วย)
                }
            }
            
            // ตรวจสอบว่าชื่อสินค้าอยู่ในชื่อที่แสกนได้ หรือในทางกลับกัน
            if (strpos($productName, $searchName) !== false || strpos($searchName, $productName) !== false) {
                // ถ้ามีหน่วย ให้ตรวจสอบหน่วยด้วย
                if (!empty($searchUnit) && !empty($productUnit)) {
                    if ($productUnit === $searchUnit || strpos($productUnit, $searchUnit) !== false || strpos($searchUnit, $productUnit) !== false) {
                        return $product; // ชื่อและหน่วยสอดคล้องกัน
                    }
                } else {
                    return $product; // ชื่อสอดคล้องกัน (ไม่มีหน่วย)
                }
            }
        }
        
        return null;
    }

    /**
     * แสกนเอกสารด้วย Google Vision API
     */
    public function scanGoogleVision(Request $request)
    {
        $request->validate([
            'image' => 'required|image|mimes:jpeg,png,jpg,gif|max:10240', // 10MB max
        ]);

        try {
            // อัพโหลดไฟล์
            $image = $request->file('image');
            $filename = Str::random(40) . '.' . $image->getClientOriginalExtension();
            $path = $image->storeAs('uploads', $filename, 'public');

            // อ่านไฟล์และแปลงเป็น base64
            $imagePath = storage_path('app/public/' . $path);
            $imageData = file_get_contents($imagePath);
            $base64Image = base64_encode($imageData);
            $mimeType = $image->getMimeType();

            // เรียกใช้ Google Vision API เพื่อแสกนเอกสาร
            $rawText = $this->googleVisionService->scanImage($base64Image, $mimeType);

            // ลบไฟล์ชั่วคราว
            Storage::disk('public')->delete($path);

            // Return raw text (ให้ frontend parse เอง)
            return response()->json([
                'success' => true,
                'rawText' => $rawText,
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาด: ' . $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Parse และ Match สินค้าจาก Google Vision text
     */
    public function parseAndMatchGoogleVision(Request $request)
    {
        $request->validate([
            'text' => 'required|string',
        ]);

        try {
            $text = $request->input('text');
            
            // Parse text เป็น items
            $items = $this->googleVisionService->parseProductList($text);
            
            // ดึงข้อมูลสินค้าทั้งหมดจากฐานข้อมูล
            $products = Product::all();
            
            // Match สินค้า
            $matchedItems = $this->googleVisionService->matchProducts($items, $products);

            return response()->json([
                'success' => true,
                'items' => $items,
                'matchedItems' => $matchedItems,
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาด: ' . $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Match สินค้าจาก Gemini JSON (ใช้ rule-based matching)
     */
    public function matchGeminiJson(Request $request)
    {
        $request->validate([
            'jsonData' => 'required|array',
        ]);

        try {
            $jsonData = $request->input('jsonData');
            
            // แปลง JSON จาก Gemini เป็น items array
            $items = [];
            if (isset($jsonData['items']) && is_array($jsonData['items'])) {
                foreach ($jsonData['items'] as $item) {
                    $items[] = [
                        'name' => $item['name'] ?? '',
                        'quantity' => $item['quantity'] ?? 1,
                        'price' => $item['price'] ?? null,
                        'unit' => $item['unit'] ?? null,
                    ];
                }
            }
            
            // ดึงข้อมูลสินค้าทั้งหมดจากฐานข้อมูล
            $products = Product::all();
            
            // Match สินค้า (ใช้ rule-based logic จาก GoogleVisionService)
            $matchedItems = $this->googleVisionService->matchProducts($items, $products);

            return response()->json([
                'success' => true,
                'items' => $items,
                'matchedItems' => $matchedItems,
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'เกิดข้อผิดพลาด: ' . $e->getMessage(),
            ], 422);
        }
    }
}

