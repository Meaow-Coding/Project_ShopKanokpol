<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

echo "=== Fixing Hash in Database ===\n\n";

// 1. ดึง user จาก database
$user = DB::table('users')->where('username', 'admin')->first();

if (!$user) {
    echo "❌ User not found!\n";
    exit(1);
}

echo "1. Current user:\n";
echo "   ID: {$user->id}\n";
echo "   Username: {$user->username}\n";
echo "   Current hash: {$user->password}\n";
echo "   Current hash length: " . strlen($user->password) . "\n";

// ทดสอบ hash ปัจจุบัน
$testCurrent = Hash::check('1234', $user->password);
echo "   Test current hash: " . ($testCurrent ? '✅ PASS' : '❌ FAIL') . "\n\n";

if (!$testCurrent) {
    echo "2. Creating new hash from '1234'...\n";
    
    // สร้าง hash ใหม่และทดสอบก่อนบันทึก
    $newHash = null;
    $attempts = 0;
    
    while ($attempts < 5) {
        $attempts++;
        $testHash = Hash::make('1234');
        $testResult = Hash::check('1234', $testHash);
        
        if ($testResult) {
            $newHash = $testHash;
            echo "   ✅ Created valid hash (attempt #{$attempts})\n";
            echo "   Hash: {$newHash}\n";
            echo "   Hash length: " . strlen($newHash) . "\n";
            echo "   Test: " . (Hash::check('1234', $newHash) ? '✅ PASS' : '❌ FAIL') . "\n";
            break;
        }
    }
    
    if ($newHash) {
        echo "\n3. Updating database...\n";
        $updated = DB::table('users')
            ->where('id', $user->id)
            ->update([
                'password' => $newHash,
                'updated_at' => now(),
            ]);
        
        echo "   Update result: " . ($updated ? "✅ Success" : "❌ Failed") . "\n\n";
        
        // 4. Verify after update
        echo "4. Verifying after update...\n";
        $updatedUser = DB::table('users')->where('id', $user->id)->first();
        
        echo "   Stored hash: {$updatedUser->password}\n";
        echo "   Stored hash length: " . strlen($updatedUser->password) . "\n";
        
        // ทดสอบหลายวิธี
        $test1 = Hash::check('1234', $updatedUser->password);
        echo "   Test 1 (Hash::check): " . ($test1 ? '✅ PASS' : '❌ FAIL') . "\n";
        
        $test2 = password_verify('1234', $updatedUser->password);
        echo "   Test 2 (password_verify): " . ($test2 ? '✅ PASS' : '❌ FAIL') . "\n";
        
        $rawPassword = DB::table('users')->where('id', $user->id)->value('password');
        $test3 = Hash::check('1234', $rawPassword);
        echo "   Test 3 (DB::value): " . ($test3 ? '✅ PASS' : '❌ FAIL') . "\n";
        
        echo "\n";
        
        if ($test1 && $test2 && $test3) {
            echo "✅✅✅ SUCCESS! Password hash is now correct!\n";
            echo "   Username: admin\n";
            echo "   Password: 1234\n";
            echo "   Login should work now!\n";
        } else {
            echo "❌ Some tests failed. Please check the output above.\n";
        }
    } else {
        echo "\n❌ Could not create valid hash!\n";
    }
} else {
    echo "✅ Current hash is already valid! No need to update.\n";
}
