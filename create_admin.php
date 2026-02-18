<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use App\Models\User;

echo "=== Creating Admin User ===\n\n";

// ลบ user admin เดิมถ้ามี
$existingUser = User::where('username', 'admin')->first();
if ($existingUser) {
    echo "Found existing admin user (ID: {$existingUser->id})\n";
    echo "Updating password...\n\n";
    
    $existingUser->password = Hash::make('1234');
    $existingUser->name = 'Admin';
    $existingUser->role = 'admin';
    $existingUser->is_active = true;
    $existingUser->save();
    
    $user = $existingUser;
    echo "User updated successfully!\n\n";
} else {
    echo "Creating new admin user...\n\n";
    
    $user = User::create([
        'username' => 'admin',
        'password' => Hash::make('1234'),
        'name' => 'Admin',
        'role' => 'admin',
        'is_active' => true,
    ]);
    
    echo "User created successfully!\n\n";
}

// Verify
echo "=== Verification ===\n";
echo "ID: {$user->id}\n";
echo "Username: {$user->username}\n";
echo "Name: {$user->name}\n";
echo "Role: {$user->role}\n";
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

