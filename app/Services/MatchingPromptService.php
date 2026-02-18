<?php

namespace App\Services;

use App\Services\GeminiService;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class MatchingPromptService
{
    protected $geminiService;
    protected $promptFilePath = 'ai/product-matching-prompt.txt';

    public function __construct(GeminiService $geminiService)
    {
        $this->geminiService = $geminiService;
    }

    /**
     * จับคู่สินค้าด้วย AI (ส่งแค่สินค้าที่ pre-filter แล้ว)
     */
    public function matchProductsWithAI($scannedItems, $filteredProducts)
    {
        if (empty($scannedItems) || empty($filteredProducts)) {
            return [];
        }

        $prompt = $this->getMatchingPrompt();
        
        // สร้าง payload สำหรับ AI
        $payload = [
            'scanned_items' => $scannedItems,
            'available_products' => $filteredProducts,
        ];

        $promptText = $this->buildPrompt($prompt, $payload);

        try {
            $response = $this->geminiService->sendTextPrompt($promptText);
            
            // Parse response
            $jsonString = $response;
            $jsonString = preg_replace('/```json\s*/', '', $jsonString);
            $jsonString = preg_replace('/```\s*/', '', $jsonString);
            $jsonString = trim($jsonString);

            $result = json_decode($jsonString, true);

            if (!isset($result['matched_items']) || !is_array($result['matched_items'])) {
                Log::warning('Invalid AI matching response', ['response' => $response]);
                return [];
            }

            // Map ข้อมูลให้ตรงกับ format ที่ต้องการ
            $mappedResults = [];
            foreach ($result['matched_items'] as $matched) {
                if (isset($matched['product_id'])) {
                    $mappedResults[] = [
                        'product_id' => $matched['product_id'],
                        'barcode' => $matched['barcode'] ?? '',
                        'matched_name' => $matched['matched_name'] ?? '',
                        'matched_unit' => $matched['matched_unit'] ?? '',
                        'confidence' => $matched['confidence'] ?? 0,
                        'matching_reason' => $matched['matching_reason'] ?? '',
                    ];
                }
            }

            return $mappedResults;

        } catch (\Exception $e) {
            Log::error('AI Matching Error', [
                'message' => $e->getMessage()
            ]);
            return [];
        }
    }

    /**
     * สร้าง prompt text
     */
    protected function buildPrompt($promptTemplate, $payload)
    {
        $scannedItemsJson = json_encode($payload['scanned_items'], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        $productsJson = json_encode($payload['available_products'], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);

        return str_replace(
            ['{scanned_items_json}', '{available_products_json}'],
            [$scannedItemsJson, $productsJson],
            $promptTemplate
        );
    }

    /**
     * ดึง matching prompt
     */
    public function getMatchingPrompt()
    {
        if (Storage::disk('local')->exists($this->promptFilePath)) {
            return Storage::disk('local')->get($this->promptFilePath);
        }
        return $this->getDefaultPrompt();
    }

    /**
     * Default matching prompt
     */
    public function getDefaultPrompt()
    {
        return <<<'PROMPT'
คุณเป็นผู้ช่วยในการจับคู่สินค้าจากเอกสารกับฐานข้อมูล

ข้อมูลที่แสกนได้:
{scanned_items_json}

รายการสินค้าที่ผ่านการ filter แล้ว (เลือกมาแล้วว่าอาจจะตรงกัน):
{available_products_json}

เงื่อนไขการจับคู่:
1. จับคู่ตามชื่อสินค้า (รองรับตัวย่อ, คำพ้อง, สลับตำแหน่งคำ, การเว้นวรรค)
   - ระวังเรื่อง spacing: "น้ำดื่ม" = "น้ำ ดื่ม" = "น้ำดื่ม " (ควรจับคู่ได้)
   - ตัวย่อ: "นม" กับ "นมสด" ควรจับคู่ได้
   - สลับตำแหน่ง: "น้ำดื่ม" กับ "ดื่มน้ำ" ควรจับคู่ได้
2. จับคู่ตามหน่วยสินค้า (ต้องตรงกันหรือใกล้เคียง, รองรับตัวย่อ, การเว้นวรรค)
   - ระวังเรื่อง spacing: "ขวด" = "ขวด " = " ขวด" (ควรจับคู่ได้)
3. ถ้าชื่อไม่ตรงกัน 100% ให้ดูคำสำคัญที่เหมือนกัน (ไม่สนใจ spacing)
4. ถ้าไม่พบสินค้าที่ตรงกัน ให้ return null สำหรับรายการนั้น

กรุณา return JSON format:
{
  "matched_items": [
    {
      "scanned_name": "ชื่อที่แสกนได้",
      "scanned_unit": "หน่วยที่แสกนได้",
      "product_id": id,
      "barcode": "บาร์โค้ด",
      "matched_name": "ชื่อสินค้าที่จับคู่ได้",
      "matched_unit": "หน่วยสินค้าที่จับคู่ได้",
      "confidence": 0-100,
      "matching_reason": "เหตุผลที่จับคู่ได้"
    }
  ]
}

กรุณา return JSON เท่านั้น ไม่ต้องใส่ข้อความอื่น
PROMPT;
    }
}

