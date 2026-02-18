<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GeminiService
{
    protected $apiKey;
    protected $apiUrl;

    public function __construct()
    {
        $this->apiKey = env('GEMINI_API_KEY');
        // ใช้ v1beta endpoint (รองรับ vision models)
        // ใช้ model ที่ available จริง: gemini-2.5-flash, gemini-2.0-flash, gemini-flash-latest
        $this->apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
    }

    /**
     * ตรวจสอบ models ที่ available
     */
    public function listAvailableModels()
    {
        if (!$this->apiKey) {
            throw new \Exception('GEMINI_API_KEY ไม่ได้ตั้งค่าไว้ใน .env');
        }

        try {
            $url = 'https://generativelanguage.googleapis.com/v1beta/models?key=' . urlencode($this->apiKey);
            $response = Http::timeout(30)->get($url);

            if ($response->successful()) {
                $data = $response->json();
                return $data['models'] ?? [];
            }

            return [];
        } catch (\Exception $e) {
            Log::error('Failed to list models', ['message' => $e->getMessage()]);
            return [];
        }
    }

    /**
     * แสกนเอกสารด้วย Gemini API
     */
    public function scanDocument($base64Image, $mimeType)
    {
        if (!$this->apiKey) {
            throw new \Exception('GEMINI_API_KEY ไม่ได้ตั้งค่าไว้ใน .env');
        }

        // ดึง prompt จากไฟล์ หรือใช้ค่า default
        $prompt = $this->getDocumentScanPrompt();

        try {
            // ตรวจสอบ API key
            if (empty($this->apiKey) || $this->apiKey === 'your_api_key_here') {
                throw new \Exception('GEMINI_API_KEY ไม่ได้ตั้งค่าหรือไม่ถูกต้อง กรุณาตรวจสอบไฟล์ .env');
            }

            // สร้าง request payload
            $payload = [
                'contents' => [
                    [
                        'parts' => [
                            [
                                'text' => $prompt
                            ],
                            [
                                'inline_data' => [
                                    'mime_type' => $mimeType,
                                    'data' => $base64Image
                                ]
                            ]
                        ]
                    ]
                ]
            ];

            // สร้าง URL พร้อม API key
            $url = $this->apiUrl . '?key=' . urlencode($this->apiKey);

            Log::info('Gemini API Request', [
                'url' => str_replace($this->apiKey, '***', $url),
                'has_image' => !empty($base64Image),
                'mime_type' => $mimeType,
                'api_key_length' => strlen($this->apiKey),
                'api_key_prefix' => substr($this->apiKey, 0, 4) . '...'
            ]);

            $response = Http::timeout(60)->post($url, $payload);

            // ถ้าได้ 404 ลองใช้ model names อื่น (models ที่ available จริง)
            $fallbackModels = [
                'gemini-2.0-flash',
                'gemini-2.0-flash-001',
                'gemini-flash-latest',
                'gemini-pro-latest',
                'gemini-2.5-pro',
            ];
            
            if ($response->status() === 404) {
                Log::warning('Gemini API model not found, trying fallback models');
                $baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/';
                
                foreach ($fallbackModels as $model) {
                    $fallbackUrl = $baseUrl . $model . ':generateContent?key=' . urlencode($this->apiKey);
                    Log::info('Trying fallback model', ['model' => $model]);
                    
                    $fallbackResponse = Http::timeout(60)->post($fallbackUrl, $payload);
                    
                    if ($fallbackResponse->successful()) {
                        $response = $fallbackResponse;
                        Log::info('Successfully used fallback model', ['model' => $model]);
                        break;
                    }
                }
            }

            if ($response->failed()) {
                $errorBody = $response->json();
                $errorMessage = $errorBody['error']['message'] ?? $response->body();
                
                Log::error('Gemini API Error', [
                    'status' => $response->status(),
                    'body' => $errorBody,
                    'raw_body' => $response->body()
                ]);

                // แสดง error message ที่เข้าใจง่ายขึ้น
                if ($response->status() === 404) {
                    throw new \Exception('ไม่พบ API endpoint กรุณาตรวจสอบ API key และ endpoint URL');
                } elseif ($response->status() === 400) {
                    throw new \Exception('คำขอไม่ถูกต้อง: ' . ($errorMessage ?? 'กรุณาตรวจสอบข้อมูลที่ส่ง'));
                } elseif ($response->status() === 401 || $response->status() === 403) {
                    throw new \Exception('API key ไม่ถูกต้องหรือไม่มีสิทธิ์ กรุณาตรวจสอบ GEMINI_API_KEY ในไฟล์ .env');
                } elseif ($response->status() === 429) {
                    // Quota exceeded
                    $retryAfter = null;
                    if (isset($errorBody['error']['details']) && is_array($errorBody['error']['details'])) {
                        foreach ($errorBody['error']['details'] as $detail) {
                            if (isset($detail['retryDelay'])) {
                                $retryAfter = $detail['retryDelay'];
                                break;
                            }
                        }
                    }
                    
                    $quotaMessage = 'โควต้า API หมดแล้ว (Free Tier: 20 requests/วัน)';
                    if ($retryAfter) {
                        $quotaMessage .= ' กรุณารอ ' . round($retryAfter) . ' วินาที';
                    }
                    $quotaMessage .= ' หรืออัพเกรด plan ที่ https://ai.google.dev/pricing';
                    
                    throw new \Exception($quotaMessage);
                } else {
                    throw new \Exception('ไม่สามารถเชื่อมต่อกับ Gemini API ได้ (HTTP ' . $response->status() . '): ' . ($errorMessage ?? ''));
                }
            }

            $responseData = $response->json();

            if (!isset($responseData['candidates'][0]['content']['parts'][0]['text'])) {
                throw new \Exception('ไม่ได้รับข้อมูลจาก Gemini API');
            }

            $text = $responseData['candidates'][0]['content']['parts'][0]['text'];

            // ลบ markdown code blocks ถ้ามี
            $text = preg_replace('/```json\s*/', '', $text);
            $text = preg_replace('/```\s*/', '', $text);
            $text = trim($text);

            return $text;

        } catch (\Exception $e) {
            Log::error('Gemini Service Error', [
                'message' => $e->getMessage()
            ]);
            throw $e;
        }
    }

    /**
     * ส่ง custom prompt พร้อมรูปภาพ
     */
    public function sendCustomPrompt($prompt, $base64Image = null, $mimeType = null)
    {
        if (!$this->apiKey) {
            throw new \Exception('GEMINI_API_KEY ไม่ได้ตั้งค่าไว้ใน .env');
        }

        try {
            // ตรวจสอบ API key
            if (empty($this->apiKey) || $this->apiKey === 'your_api_key_here') {
                throw new \Exception('GEMINI_API_KEY ไม่ได้ตั้งค่าหรือไม่ถูกต้อง กรุณาตรวจสอบไฟล์ .env');
            }

            // สร้าง request payload
            $parts = [
                ['text' => $prompt]
            ];

            // ถ้ามีรูปภาพ ให้เพิ่มเข้าไป
            if ($base64Image && $mimeType) {
                $parts[] = [
                    'inline_data' => [
                        'mime_type' => $mimeType,
                        'data' => $base64Image
                    ]
                ];
            }

            $payload = [
                'contents' => [
                    [
                        'parts' => $parts
                    ]
                ]
            ];

            // สร้าง URL พร้อม API key
            $url = $this->apiUrl . '?key=' . urlencode($this->apiKey);

            Log::info('Gemini API Custom Prompt Request', [
                'url' => str_replace($this->apiKey, '***', $url),
                'has_image' => !empty($base64Image),
                'prompt_length' => strlen($prompt)
            ]);

            $response = Http::timeout(60)->post($url, $payload);

            // ถ้าได้ 404 ลองใช้ model names อื่น
            $fallbackModels = [
                'gemini-2.0-flash',
                'gemini-2.0-flash-001',
                'gemini-flash-latest',
                'gemini-pro-latest',
                'gemini-2.5-pro',
            ];
            
            if ($response->status() === 404) {
                Log::warning('Gemini API model not found, trying fallback models');
                $baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/';
                
                foreach ($fallbackModels as $model) {
                    $fallbackUrl = $baseUrl . $model . ':generateContent?key=' . urlencode($this->apiKey);
                    $fallbackResponse = Http::timeout(60)->post($fallbackUrl, $payload);
                    
                    if ($fallbackResponse->successful()) {
                        $response = $fallbackResponse;
                        Log::info('Successfully used fallback model', ['model' => $model]);
                        break;
                    }
                }
            }

            if ($response->failed()) {
                $errorBody = $response->json();
                $errorMessage = $errorBody['error']['message'] ?? $response->body();
                
                Log::error('Gemini API Error', [
                    'status' => $response->status(),
                    'body' => $errorBody,
                ]);

                if ($response->status() === 404) {
                    throw new \Exception('ไม่พบ API endpoint กรุณาตรวจสอบ API key และ endpoint URL');
                } elseif ($response->status() === 400) {
                    throw new \Exception('คำขอไม่ถูกต้อง: ' . ($errorMessage ?? 'กรุณาตรวจสอบข้อมูลที่ส่ง'));
                } elseif ($response->status() === 401 || $response->status() === 403) {
                    throw new \Exception('API key ไม่ถูกต้องหรือไม่มีสิทธิ์ กรุณาตรวจสอบ GEMINI_API_KEY ในไฟล์ .env');
                } elseif ($response->status() === 429) {
                    // Quota exceeded - แยก error message
                    $retryAfter = null;
                    if (isset($errorBody['error']['details'][0]['retryDelay'])) {
                        $retryAfter = $errorBody['error']['details'][0]['retryDelay'];
                    }
                    
                    $quotaMessage = 'โควต้า API หมดแล้ว (Free Tier: 20 requests/วัน)';
                    if ($retryAfter) {
                        $quotaMessage .= ' กรุณารอ ' . round($retryAfter) . ' วินาที';
                    }
                    $quotaMessage .= ' หรืออัพเกรด plan ที่ https://ai.google.dev/pricing';
                    
                    throw new \Exception($quotaMessage);
                } else {
                    throw new \Exception('ไม่สามารถเชื่อมต่อกับ Gemini API ได้ (HTTP ' . $response->status() . '): ' . ($errorMessage ?? ''));
                }
            }

            $responseData = $response->json();

            if (!isset($responseData['candidates'][0]['content']['parts'][0]['text'])) {
                throw new \Exception('ไม่ได้รับข้อมูลจาก Gemini API');
            }

            $text = $responseData['candidates'][0]['content']['parts'][0]['text'];
            return trim($text);

        } catch (\Exception $e) {
            Log::error('Gemini Service Error', [
                'message' => $e->getMessage()
            ]);
            throw $e;
        }
    }

    /**
     * ส่ง text prompt เท่านั้น (ไม่มีรูปภาพ)
     */
    public function sendTextPrompt($prompt)
    {
        return $this->sendCustomPrompt($prompt);
    }

    /**
     * ดึง prompt สำหรับ document scan
     */
    protected function getDocumentScanPrompt()
    {
        $promptFilePath = 'ai/document-scan-prompt.txt';
        
        if (\Illuminate\Support\Facades\Storage::disk('local')->exists($promptFilePath)) {
            return \Illuminate\Support\Facades\Storage::disk('local')->get($promptFilePath);
        }

        // ค่า default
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
}

