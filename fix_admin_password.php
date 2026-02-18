<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

echo "=== Fixing Admin Password ===\n\n";

// Get first user or create one
$user = DB::table('users')->first();

if ($user) {
    echo "Found user ID: {$user->id}\n";
    echo "Current username: " . ($user->username ?? 'null') . "\n";
    echo "Current is_active: " . ($user->is_active ?? 'null') . "\n\n";
    
    // Hash password
    $hashedPassword = Hash::make('1234');
    echo "Hashing password '1234'...\n";
    echo "Hash (first 30 chars): " . substr($hashedPassword, 0, 30) . "...\n\n";
    
    // Update directly in database
    $updated = DB::table('users')
        ->where('id', $user->id)
        ->update([
            'username' => 'admin',
            'password' => $hashedPassword,
            'name' => 'Admin',
            'role' => 'admin',
            'is_active' => 1,
            'updated_at' => now(),
        ]);
    
    echo "Update result: " . ($updated ? "Success (updated {$updated} row(s))" : "Failed") . "\n\n";
    
    // Verify
    $updatedUser = DB::table('users')->where('id', $user->id)->first();
    if ($updatedUser) {
        echo "=== Verification ===\n";
        echo "Username: {$updatedUser->username}\n";
        echo "Role: " . ($updatedUser->role ?? 'null') . "\n";
        echo "Is Active: " . ($updatedUser->is_active ? '1' : '0') . "\n";
        
        // Test password
        $passwordCheck = Hash::check('1234', $updatedUser->password);
        echo "Password check (1234): " . ($passwordCheck ? '✓ PASS' : '✗ FAIL') . "\n";
        
        if ($passwordCheck && $updatedUser->is_active) {
            echo "\n✓ User is ready for login!\n";
            echo "  Username: admin\n";
            echo "  Password: 1234\n";
        } else {
            echo "\n✗ User is NOT ready for login!\n";
            if (!$passwordCheck) {
                echo "  - Password check failed\n";
            }
            if (!$updatedUser->is_active) {
                echo "  - Account is not active\n";
            }
        }
    }
} else {
    echo "No user found. Creating new user...\n";
    
    $hashedPassword = Hash::make('1234');
    $userId = DB::table('users')->insertGetId([
        'username' => 'admin',
        'password' => $hashedPassword,
        'name' => 'Admin',
        'role' => 'admin',
        'is_active' => 1,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    
    echo "User created with ID: {$userId}\n";
    echo "Username: admin\n";
    echo "Password: 1234\n";
}
