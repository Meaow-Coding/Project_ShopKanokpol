<?php

/**
 * สคริปต์ทดสอบ Google Vision API
 * 
 * วิธีใช้งาน:
 * 1. ตั้งค่า GOOGLE_VISION_API_KEY ใน .env
 * 2. รัน: docker exec project_kanokpol_apache php /var/www/html/test-google-vision.php
 * 
 * หรือรันจาก local:
 * php test-google-vision.php
 */

require __DIR__ . '/vendor/autoload.php';

// โหลด .env
$dotenv = Dotenv\Dotenv::createImmutable(__DIR__);
$dotenv->load();

$apiKey = $_ENV['GOOGLE_VISION_API_KEY'] ?? null;

if (!$apiKey) {
    echo "❌ ไม่พบ GOOGLE_VISION_API_KEY ใน .env\n";
    echo "กรุณาเพิ่ม GOOGLE_VISION_API_KEY=your_api_key_here ในไฟล์ .env\n";
    exit(1);
}

echo "========================================\n";
echo "ทดสอบ Google Vision API\n";
echo "========================================\n";
echo "\n";

// ตรวจสอบ API Key format
if (!preg_match('/^AIza/', $apiKey)) {
    echo "⚠️  ข้อความเตือน: API Key ไม่ได้เริ่มต้นด้วย 'AIza...'\n";
    echo "   API Key ที่ถูกต้องควรเริ่มต้นด้วย 'AIza...'\n";
    echo "\n";
}

echo "[1] ตรวจสอบ API Key...\n";
echo "    API Key: " . substr($apiKey, 0, 10) . "...\n";
echo "    [OK] พบ API Key\n";
echo "\n";

// สร้างรูปภาพทดสอบ (รูปสี่เหลี่ยมสีขาวที่มีข้อความ "Test")
// ใช้ base64 image ที่มีข้อความ "Hello World" สำหรับทดสอบ
$testImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

echo "[2] ทดสอบเรียก Google Vision API...\n";
echo "    กำลังส่ง request...\n";

try {
    $url = 'https://vision.googleapis.com/v1/images:annotate?key=' . urlencode($apiKey);
    
    $requestBody = [
        'requests' => [
            [
                'image' => [
                    'content' => $testImageBase64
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
    
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($requestBody));
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json'
    ]);
    curl_setopt($ch, CURLOPT_TIMEOUT, 30);
    
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    curl_close($ch);
    
    if ($error) {
        throw new \Exception("cURL Error: " . $error);
    }
    
    $data = json_decode($response, true);
    
    if ($httpCode === 200) {
        echo "    [OK] API ทำงานได้ปกติ\n";
        echo "\n";
        
        if (isset($data['responses'][0]['textAnnotations'][0]['description'])) {
            $text = $data['responses'][0]['textAnnotations'][0]['description'];
            echo "[3] ผลลัพธ์:\n";
            echo "    ข้อความที่แสกนได้: " . substr($text, 0, 100) . "...\n";
        } else {
            echo "[3] ผลลัพธ์:\n";
            echo "    ไม่พบข้อความในรูปภาพ (อาจเป็นเพราะรูปทดสอบไม่มีข้อความ)\n";
        }
        
        echo "\n";
        echo "✅ การตั้งค่า Google Vision API สำเร็จ!\n";
        echo "\n";
        echo "หมายเหตุ: ถ้ารูปทดสอบไม่มีข้อความ ผลลัพธ์อาจเป็นค่าว่าง\n";
        echo "          แต่ถ้า API ทำงานได้ (HTTP 200) แสดงว่าการตั้งค่าถูกต้อง\n";
        
    } elseif ($httpCode === 400) {
        echo "    [ERROR] Bad Request\n";
        if (isset($data['error']['message'])) {
            echo "    ข้อความ: " . $data['error']['message'] . "\n";
        }
        echo "\n";
        echo "❌ การตั้งค่าไม่สำเร็จ\n";
        echo "   กรุณาตรวจสอบ:\n";
        echo "   1. API Key ถูกต้องหรือไม่\n";
        echo "   2. Cloud Vision API เปิดใช้งานแล้วหรือไม่\n";
        exit(1);
        
    } elseif ($httpCode === 403) {
        echo "    [ERROR] Forbidden\n";
        if (isset($data['error']['message'])) {
            echo "    ข้อความ: " . $data['error']['message'] . "\n";
        }
        echo "\n";
        echo "❌ การตั้งค่าไม่สำเร็จ\n";
        echo "   กรุณาตรวจสอบ:\n";
        echo "   1. API Key มีสิทธิ์เข้าถึง Cloud Vision API หรือไม่\n";
        echo "   2. Cloud Vision API เปิดใช้งานแล้วหรือไม่\n";
        echo "   3. API Key restrictions ถูกต้องหรือไม่\n";
        exit(1);
        
    } else {
        echo "    [ERROR] HTTP $httpCode\n";
        if (isset($data['error']['message'])) {
            echo "    ข้อความ: " . $data['error']['message'] . "\n";
        }
        echo "\n";
        echo "❌ เกิดข้อผิดพลาด\n";
        echo "   Response: " . substr($response, 0, 200) . "...\n";
        exit(1);
    }
    
} catch (\Exception $e) {
    echo "    [ERROR] " . $e->getMessage() . "\n";
    echo "\n";
    echo "❌ เกิดข้อผิดพลาด\n";
    exit(1);
}

echo "\n";
echo "========================================\n";
echo "สรุป\n";
echo "========================================\n";
echo "\n";
echo "✅ Google Vision API พร้อมใช้งานแล้ว!\n";
echo "\n";
echo "ขั้นตอนต่อไป:\n";
echo "1. ไปที่หน้าเลือกสินค้า\n";
echo "2. กดปุ่ม 'แสกนเอกสาร'\n";
echo "3. เลือก 'Google Vision' ใน toggle\n";
echo "4. อัพโหลดรูปภาพเอกสาร\n";
echo "\n";

