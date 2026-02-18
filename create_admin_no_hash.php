<?php

require __DIR__.'/vendor/autoload.php';

// Override DB_HOST for local script execution
putenv('DB_HOST=127.0.0.1');

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

echo "=== Creating Admin User Without Hash (for testing) ===\n\n";

// 1. ลบ user admin เดิม
echo "1. Deleting existing admin user...\n";
$deleted = DB::table('users')->where('username', 'admin')->delete();
echo "   Deleted {$deleted} user(s)\n\n";

// 2. สร้าง user ใหม่โดยไม่ hash password (เก็บเป็น plain text)
echo "2. Creating new admin user WITHOUT hashing password...\n";
$userId = DB::table('users')->insertGetId([
    'username' => 'admin',
    'password' => '1234', // ไม่ hash - เก็บเป็น plain text
    'name' => 'Admin',
    'role' => 'admin',
    'is_active' => 1,
    'created_at' => now(),
    'updated_at' => now(),
]);

echo "   User created with ID: {$userId}\n\n";

// 3. ตรวจสอบ password ที่เก็บ
echo "3. Checking stored password...\n";
$user = DB::table('users')->where('id', $userId)->first();

if (!$user) {
    echo "   ❌ User not found after creation!\n";
    exit(1);
}

echo "   User ID: {$user->id}\n";
echo "   Username: {$user->username}\n";
echo "   Stored password: '{$user->password}'\n";
echo "   Password length: " . strlen($user->password) . "\n";
echo "   Password matches '1234': " . ($user->password === '1234' ? '✅ YES' : '❌ NO') . "\n\n";

// 4. ทดสอบ Hash::check (ควร fail เพราะไม่ได้ hash)
echo "4. Testing Hash::check (should fail because password is not hashed)...\n";
$test1 = Hash::check('1234', $user->password);
echo "   Hash::check('1234', plain text): " . ($test1 ? '✅ PASS (unexpected!)' : '❌ FAIL (expected)') . "\n\n";

// 5. สร้าง hash ใหม่และอัปเดต
echo "5. Creating hash and updating...\n";
$hashedPassword = Hash::make('1234');
echo "   New hash: {$hashedPassword}\n";
echo "   Hash length: " . strlen($hashedPassword) . "\n";

// ทดสอบ hash ก่อนบันทึก
$testHash = Hash::check('1234', $hashedPassword);
echo "   Test hash before saving: " . ($testHash ? '✅ PASS' : '❌ FAIL') . "\n\n";

if ($testHash) {
    echo "6. Updating password with hash...\n";
    $updated = DB::table('users')
        ->where('id', $user->id)
        ->update([
            'password' => $hashedPassword,
            'updated_at' => now(),
        ]);
    
    echo "   Update result: " . ($updated ? "✅ Success" : "❌ Failed") . "\n\n";
    
    // 7. ตรวจสอบหลังอัปเดต
    echo "7. Verifying after update...\n";
    $updatedUser = DB::table('users')->where('id', $user->id)->first();
    
    echo "   Stored hash: {$updatedUser->password}\n";
    echo "   Hash length: " . strlen($updatedUser->password) . "\n";
    echo "   Hash format: " . (preg_match('/^\$2[ay]\$\d{2}\$/', $updatedUser->password) ? '✅ Valid' : '❌ Invalid') . "\n\n";
    
    // 8. ทดสอบ password
    echo "8. Testing password after hash update...\n";
    $test2 = Hash::check('1234', $updatedUser->password);
    echo "   Hash::check('1234', hashed): " . ($test2 ? '✅ PASS' : '❌ FAIL') . "\n";
    
    $test3 = password_verify('1234', $updatedUser->password);
    echo "   password_verify('1234', hashed): " . ($test3 ? '✅ PASS' : '❌ FAIL') . "\n";
    
    $rawPassword = DB::table('users')->where('id', $user->id)->value('password');
    $test4 = Hash::check('1234', $rawPassword);
    echo "   Hash::check('1234', raw from DB): " . ($test4 ? '✅ PASS' : '❌ FAIL') . "\n\n";
    
    // 9. สรุป
    echo "=== Summary ===\n";
    if ($test2 && $test3 && $test4) {
        echo "✅✅✅ SUCCESS! Admin user created and password hashed correctly!\n";
        echo "   Username: admin\n";
        echo "   Password: 1234\n";
        echo "   Login should work now!\n";
    } else {
        echo "❌ Some tests failed. Please check the output above.\n";
    }
} else {
    echo "❌ Hash creation failed! Cannot proceed.\n";
}
