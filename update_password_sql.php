<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

// สร้าง hash ใหม่
$newHash = Hash::make('1234');

// ทดสอบ hash ก่อน
$test = Hash::check('1234', $newHash);

if ($test) {
    // อัปเดตโดยใช้ SQL โดยตรง
    $sql = "UPDATE users SET password = ? WHERE username = 'admin'";
    $result = DB::statement($sql, [$newHash]);
    
    // ตรวจสอบ
    $user = DB::table('users')->where('username', 'admin')->first();
    $verify = Hash::check('1234', $user->password);
    
    echo json_encode([
        'success' => $verify,
        'new_hash' => $newHash,
        'stored_hash' => $user->password,
        'hash_match' => ($newHash === $user->password),
        'test_result' => $verify,
    ], JSON_PRETTY_PRINT);
} else {
    echo json_encode(['error' => 'Failed to create valid hash'], JSON_PRETTY_PRINT);
}
