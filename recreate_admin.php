<?php

require __DIR__.'/vendor/autoload.php';

// Override DB_HOST for local script execution
putenv('DB_HOST=127.0.0.1');

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

echo "=== Recreating Admin User ===\n\n";

// 1. ลบ user admin เดิม
echo "1. Deleting existing admin user...\n";
$deleted = DB::table('users')->where('username', 'admin')->delete();
echo "   Deleted {$deleted} user(s)\n\n";

// 2. สร้าง hash ใหม่จาก '1234'
echo "2. Creating new hash from '1234'...\n";
$hashedPassword = Hash::make('1234');
echo "   Hash: {$hashedPassword}\n";
echo "   Hash length: " . strlen($hashedPassword) . "\n";

// ทดสอบ hash ก่อนบันทึก
$testHash = Hash::check('1234', $hashedPassword);
echo "   Test hash: " . ($testHash ? '✅ PASS' : '❌ FAIL') . "\n\n";

if (!$testHash) {
    echo "❌ Hash creation failed!\n";
    exit(1);
}

// 3. สร้าง user ใหม่
echo "3. Creating new admin user...\n";
$userId = DB::table('users')->insertGetId([
    'username' => 'admin',
    'password' => $hashedPassword,
    'name' => 'Admin',
    'role' => 'admin',
    'is_active' => 1,
    'created_at' => now(),
    'updated_at' => now(),
]);

echo "   User created with ID: {$userId}\n\n";

// 4. ตรวจสอบ user ที่สร้าง
echo "4. Verifying created user...\n";
$user = DB::table('users')->where('id', $userId)->first();

if (!$user) {
    echo "   ❌ User not found after creation!\n";
    exit(1);
}

echo "   User ID: {$user->id}\n";
echo "   Username: {$user->username}\n";
echo "   Name: {$user->name}\n";
echo "   Role: {$user->role}\n";
echo "   Is Active: " . ($user->is_active ? '1' : '0') . "\n";
echo "   Password hash: {$user->password}\n";
echo "   Password hash length: " . strlen($user->password) . "\n\n";

// 5. ทดสอบ password
echo "5. Testing password...\n";
$test1 = Hash::check('1234', $user->password);
echo "   Hash::check('1234', stored): " . ($test1 ? '✅ PASS' : '❌ FAIL') . "\n";

$test2 = password_verify('1234', $user->password);
echo "   password_verify('1234', stored): " . ($test2 ? '✅ PASS' : '❌ FAIL') . "\n";

$rawPassword = DB::table('users')->where('id', $user->id)->value('password');
$test3 = Hash::check('1234', $rawPassword);
echo "   Hash::check('1234', raw from DB): " . ($test3 ? '✅ PASS' : '❌ FAIL') . "\n\n";

// 6. ทดสอบ password ผิด
echo "6. Testing wrong passwords (should all fail)...\n";
$wrongPasswords = ['12345', 'admin', 'password', '123'];
foreach ($wrongPasswords as $wrong) {
    $test = Hash::check($wrong, $user->password);
    echo "   Hash::check('{$wrong}', ...): " . ($test ? '❌ PASS (unexpected!)' : '✅ FAIL (expected)') . "\n";
}
echo "\n";

// 7. สรุป
echo "=== Summary ===\n";
if ($test1 && $test2 && $test3) {
    echo "✅✅✅ SUCCESS! Admin user created successfully!\n";
    echo "   Username: admin\n";
    echo "   Password: 1234\n";
    echo "   Login should work now!\n";
} else {
    echo "❌ Some tests failed. Please check the output above.\n";
}
