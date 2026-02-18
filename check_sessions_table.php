<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\DB;

echo "=== ตรวจสอบโครงสร้างตาราง sessions ===\n\n";

try {
    $columns = DB::select('DESCRIBE sessions');
    
    echo "จำนวนฟิลด์: " . count($columns) . "\n\n";
    echo "รายละเอียดฟิลด์:\n";
    echo str_repeat("-", 60) . "\n";
    printf("%-20s %-20s %-10s\n", "Field", "Type", "Null");
    echo str_repeat("-", 60) . "\n";
    
    foreach ($columns as $col) {
        printf("%-20s %-20s %-10s\n", $col->Field, $col->Type, $col->Null);
    }
    
    echo "\n";
    echo "=== ฟิลด์ที่ควรมี (ตาม migration) ===\n";
    echo "1. id (string, primary key)\n";
    echo "2. user_id (foreignId, nullable, indexed)\n";
    echo "3. ip_address (string, nullable)\n";
    echo "4. user_agent (text, nullable)\n";
    echo "5. payload (longText)\n";
    echo "6. last_activity (integer, indexed)\n";
    
    if (count($columns) < 6) {
        echo "\n⚠️  ผิดปกติ! ตาราง sessions มีฟิลด์ไม่ครบ\n";
        echo "ควรมี 6 ฟิลด์ แต่มี " . count($columns) . " ฟิลด์\n";
    } else {
        echo "\n✅ ตาราง sessions มีฟิลด์ครบถ้วน\n";
    }
    
} catch (\Exception $e) {
    echo "❌ เกิดข้อผิดพลาด: " . $e->getMessage() . "\n";
}

