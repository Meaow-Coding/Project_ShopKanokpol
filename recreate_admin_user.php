<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

echo "=== Recreating Admin User ===\n\n";

// ลบ user ที่มี username = 'admin' ทั้งหมด
$deleted = DB::table('users')->where('username', 'admin')->delete();
echo "Deleted {$deleted} user(s) with username 'admin'\n\n";

// สร้าง user ใหม่
$hashedPassword = Hash::make('1234');
echo "Hashing password '1234'...\n";
echo "Hash (first 30 chars): " . substr($hashedPassword, 0, 30) . "...\n\n";

$userId = DB::table('users')->insertGetId([
    'username' => 'admin',
    'password' => $hashedPassword,
    'name' => 'Admin',
    'role' => 'admin',
    'is_active' => 1,
    'created_at' => now(),
    'updated_at' => now(),
]);

echo "User created with ID: {$userId}\n\n";

// Verify
$user = DB::table('users')->where('id', $userId)->first();
if ($user) {
    echo "=== Verification ===\n";
    echo "ID: {$user->id}\n";
    echo "Username: {$user->username}\n";
    echo "Name: " . ($user->name ?? 'null') . "\n";
    echo "Role: " . ($user->role ?? 'null') . "\n";
    echo "Is Active: " . ($user->is_active ? '1' : '0') . "\n";
    
    // Test password
    $passwordCheck = Hash::check('1234', $user->password);
    echo "Password check (1234): " . ($passwordCheck ? '✓ PASS' : '✗ FAIL') . "\n";
    
    if ($passwordCheck && $user->is_active) {
        echo "\n✓ User is ready for login!\n";
        echo "  Username: admin\n";
        echo "  Password: 1234\n";
    } else {
        echo "\n✗ User is NOT ready for login!\n";
        if (!$passwordCheck) {
            echo "  - Password check failed\n";
        }
        if (!$user->is_active) {
            echo "  - Account is not active\n";
        }
    }
} else {
    echo "ERROR: User not found after creation!\n";
}
