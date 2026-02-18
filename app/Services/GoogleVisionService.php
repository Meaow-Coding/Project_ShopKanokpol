<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GoogleVisionService
{
    protected $apiKey;
    protected $apiUrl;

    public function __construct()
    {
        $this->apiKey = env('GOOGLE_VISION_API_KEY');
        $this->apiUrl = 'https://vision.googleapis.com/v1/images:annotate';
    }

    /**
     * แสกนรูปภาพด้วย Google Vision API
     */
    public function scanImage($base64Image, $mimeType = 'image/jpeg')
    {
        if (!$this->apiKey) {
            throw new \Exception('GOOGLE_VISION_API_KEY ไม่ได้ตั้งค่าไว้ใน .env');
        }

        try {
            $url = $this->apiUrl . '?key=' . urlencode($this->apiKey);

            $requestBody = [
                'requests' => [
                    [
                        'image' => [
                            'content' => $base64Image
                        ],
                        'features' => [
                            [
                                'type' => 'TEXT_DETECTION',
                                'maxResults' => 1
                            ]
                        ]
                    ]
                ]
            ];

            $response = Http::timeout(30)->post($url, $requestBody);

            if (!$response->successful()) {
                $error = $response->json();
                $errorMessage = $error['error']['message'] ?? 'เกิดข้อผิดพลาดในการเรียก Google Vision API';
                throw new \Exception($errorMessage);
            }

            $data = $response->json();

            // ดึงข้อความที่แสกนได้
            $text = '';
            if (isset($data['responses'][0]['textAnnotations'][0]['description'])) {
                $text = $data['responses'][0]['textAnnotations'][0]['description'];
            }

            return $text;

        } catch (\Exception $e) {
            Log::error('Google Vision API Error', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            throw new \Exception('เกิดข้อผิดพลาดในการแสกนเอกสาร: ' . $e->getMessage());
        }
    }

    /**
     * Parse ข้อความเป็นรายการสินค้า
     * Format: "ชื่อสินค้า จำนวน" หรือ "ชื่อสินค้า หน่วย จำนวน"
     */
    public function parseProductList($text)
    {
        $items = [];
        $lines = explode("\n", $text);
        
        foreach ($lines as $line) {
            $line = trim($line);
            if (empty($line)) {
                continue;
            }

            // Pattern 1: "ชื่อสินค้า จำนวน" (จำนวนอยู่ท้าย)
            // Pattern 2: "ชื่อสินค้า หน่วย จำนวน" (หน่วยอยู่กลาง จำนวนอยู่ท้าย)
            // หาจำนวนที่ท้ายบรรทัด
            $match = preg_match('/^(.+?)\s+(\d+)$/', $line, $matches);
            
            if ($match && count($matches) >= 3) {
                $namePart = trim($matches[1]);
                $quantity = (int)$matches[2];
                
                // พยายามแยกชื่อและหน่วย (ถ้ามี)
                // ตรวจสอบว่ามีหน่วยหรือไม่ (หน่วยมักจะเป็นคำสั้นๆ)
                // สำหรับตอนนี้ ยังไม่แยกหน่วยออกมา เพราะ format เป็น "ชื่อสินค้า จำนวน"
                // ถ้าในอนาคตมี format "ชื่อสินค้า หน่วย จำนวน" ก็ต้อง parse เพิ่ม
                
                $items[] = [
                    'name' => $namePart,
                    'quantity' => $quantity,
                    'price' => null,
                    'unit' => null // ยังไม่มีหน่วยใน format ปัจจุบัน
                ];
            } else {
                // ถ้าไม่มีจำนวน → จำนวน = 1
                $items[] = [
                    'name' => $line,
                    'quantity' => 1,
                    'price' => null,
                    'unit' => null
                ];
            }
        }

        return $items;
    }

    /**
     * Normalize spacing สำหรับการเปรียบเทียบ
     */
    protected function normalizeSpacing($text)
    {
        return preg_replace('/\s+/', '', mb_strtolower(trim($text)));
    }

    /**
     * Match สินค้ากับฐานข้อมูล
     * - Match ชื่อสินค้า 100%
     * - Match หน่วยสินค้า (ถ้ามี)
     */
    public function matchProducts($items, $products)
    {
        $matchedItems = [];

        foreach ($items as $item) {
            $itemName = trim($item['name']);
            $itemQuantity = $item['quantity'] ?? 1;
            $itemUnit = $item['unit'] ?? null;
            
            // Normalize ชื่อสินค้า
            $normalizedItemName = $this->normalizeSpacing($itemName);
            
            // หาสินค้าที่ชื่อตรงกัน 100%
            $candidates = [];
            foreach ($products as $product) {
                $productName = trim($product->name);
                $normalizedProductName = $this->normalizeSpacing($productName);
                
                // ตรวจสอบว่าชื่อตรงกัน 100%
                if ($normalizedProductName === $normalizedItemName) {
                    $candidates[] = $product;
                }
            }

            // ถ้ามีหลายตัว (ชื่อเหมือนกัน แต่หน่วยต่างกัน)
            $matchDetails = null;
            if (count($candidates) > 1) {
                // หาหน่วยที่เหมาะสม
                $result = $this->selectBestUnitWithDetails($candidates, $item);
                $matchedProduct = $result['product'];
                $matchDetails = $result['details'];
            } elseif (count($candidates) === 1) {
                $matchedProduct = $candidates[0];
                $matchDetails = 'พบสินค้าที่ชื่อตรงกัน 100% (มีเพียงรายการเดียว)';
            } else {
                $matchedProduct = null;
                $matchDetails = 'ไม่พบสินค้าที่ชื่อตรงกัน 100% ในฐานข้อมูล';
            }

            if ($matchedProduct) {
                $matchedItems[] = [
                    'product_id' => $matchedProduct->id,
                    'barcode' => $matchedProduct->code,
                    'name' => $matchedProduct->name,
                    'unit' => $matchedProduct->unit,
                    'quantity' => $itemQuantity,
                    'price' => $matchedProduct->price,
                    'total' => $itemQuantity * $matchedProduct->price,
                    'original_name' => $itemName,
                    'original_unit' => $itemUnit,
                    'original_quantity' => $itemQuantity,
                    'original_price' => $item['price'] ?? null,
                    'confidence' => 'high',
                    'match_reason' => $matchDetails ?? 'ชื่อสินค้าตรงกัน 100%',
                    'candidates_count' => count($candidates)
                ];
            } else {
                $matchedItems[] = [
                    'name' => $itemName,
                    'quantity' => $itemQuantity,
                    'price' => $item['price'] ?? null,
                    'unit' => $itemUnit,
                    'original_name' => $itemName,
                    'original_unit' => $itemUnit,
                    'original_quantity' => $itemQuantity,
                    'original_price' => $item['price'] ?? null,
                    'product_id' => null,
                    'matchedProduct' => null,
                    'confidence' => 'low',
                    'match_reason' => $matchDetails ?? 'ไม่พบสินค้าที่ตรงกัน',
                    'candidates_count' => 0
                ];
            }
        }

        return $matchedItems;
    }

    /**
     * เลือกหน่วยที่เหมาะสม
     * - ถ้า OCR มีหน่วย → match หน่วยนั้น (เช่น "100" → "ขด100", "ม" → "เมตร")
     * - ถ้า OCR ไม่มีหน่วย → ใช้หน่วยเล็ก (ไม่มีตัวเลข)
     */
    protected function selectBestUnit($candidates, $item)
    {
        $result = $this->selectBestUnitWithDetails($candidates, $item);
        return $result['product'];
    }

    /**
     * เลือกหน่วยที่เหมาะสมพร้อมรายละเอียดเงื่อนไข
     */
    protected function selectBestUnitWithDetails($candidates, $item)
    {
        $itemName = trim($item['name']);
        $itemUnit = $item['unit'] ?? null;
        
        // ถ้าไม่มีหน่วยใน item → ใช้หน่วยเล็ก (ไม่มีตัวเลข)
        if (empty($itemUnit)) {
            foreach ($candidates as $candidate) {
                $unit = trim($candidate->unit ?? '');
                // ตรวจสอบว่าไม่มีตัวเลขในหน่วย
                if (!preg_match('/\d/', $unit)) {
                    return [
                        'product' => $candidate,
                        'details' => 'พบสินค้าที่ชื่อตรงกัน 100% จำนวน ' . count($candidates) . ' รายการ (หน่วยต่างกัน) - เลือกหน่วยเล็ก (ไม่มีตัวเลข): "' . $unit . '"'
                    ];
                }
            }
            // ถ้าไม่มีหน่วยเล็ก → ใช้ตัวแรก
            return [
                'product' => $candidates[0],
                'details' => 'พบสินค้าที่ชื่อตรงกัน 100% จำนวน ' . count($candidates) . ' รายการ (หน่วยต่างกัน) - ไม่พบหน่วยเล็ก เลือกรายการแรก: "' . ($candidates[0]->unit ?? 'ไม่มีหน่วย') . '"'
            ];
        }

        // ถ้ามีหน่วยใน item → match หน่วยนั้น
        $normalizedItemUnit = $this->normalizeSpacing($itemUnit);
        
        // 1. Match หน่วยตรงกัน (เช่น "ม" → "เมตร")
        foreach ($candidates as $candidate) {
            $productUnit = trim($candidate->unit ?? '');
            $normalizedProductUnit = $this->normalizeSpacing($productUnit);
            
            // ตรวจสอบว่าหน่วยตรงกัน
            if ($normalizedProductUnit === $normalizedItemUnit) {
                return [
                    'product' => $candidate,
                    'details' => 'พบสินค้าที่ชื่อตรงกัน 100% จำนวน ' . count($candidates) . ' รายการ (หน่วยต่างกัน) - หน่วยตรงกัน 100%: "' . $itemUnit . '" = "' . $productUnit . '"'
                ];
            }
            
            // ตรวจสอบว่าหน่วยมีส่วนที่เหมือนกัน (เช่น "ม" ใน "เมตร")
            if (strpos($normalizedProductUnit, $normalizedItemUnit) !== false || 
                strpos($normalizedItemUnit, $normalizedProductUnit) !== false) {
                return [
                    'product' => $candidate,
                    'details' => 'พบสินค้าที่ชื่อตรงกัน 100% จำนวน ' . count($candidates) . ' รายการ (หน่วยต่างกัน) - หน่วยมีส่วนที่เหมือนกัน: "' . $itemUnit . '" อยู่ใน "' . $productUnit . '" หรือในทางกลับกัน'
                ];
            }
        }
        
        // 2. Match ตัวเลขในหน่วย (เช่น "100" ใน "ขด100")
        if (preg_match('/\d+/', $itemUnit, $itemMatches)) {
            $itemNumber = $itemMatches[0];
            foreach ($candidates as $candidate) {
                $productUnit = trim($candidate->unit ?? '');
                if (preg_match('/\d+/', $productUnit, $productMatches)) {
                    if ($itemNumber === $productMatches[0]) {
                        return [
                            'product' => $candidate,
                            'details' => 'พบสินค้าที่ชื่อตรงกัน 100% จำนวน ' . count($candidates) . ' รายการ (หน่วยต่างกัน) - ตัวเลขในหน่วยตรงกัน: "' . $itemNumber . '" ในหน่วย "' . $itemUnit . '" = "' . $productUnit . '"'
                        ];
                    }
                }
            }
        }

        // ถ้าไม่ match → ใช้หน่วยเล็ก
        foreach ($candidates as $candidate) {
            $unit = trim($candidate->unit ?? '');
            if (!preg_match('/\d/', $unit)) {
                return [
                    'product' => $candidate,
                    'details' => 'พบสินค้าที่ชื่อตรงกัน 100% จำนวน ' . count($candidates) . ' รายการ (หน่วยต่างกัน) - ไม่สามารถ match หน่วยได้ เลือกหน่วยเล็ก (ไม่มีตัวเลข): "' . $unit . '"'
                ];
            }
        }

        return [
            'product' => $candidates[0],
            'details' => 'พบสินค้าที่ชื่อตรงกัน 100% จำนวน ' . count($candidates) . ' รายการ (หน่วยต่างกัน) - ไม่สามารถ match หน่วยได้และไม่พบหน่วยเล็ก เลือกรายการแรก: "' . ($candidates[0]->unit ?? 'ไม่มีหน่วย') . '"'
        ];
    }
}

