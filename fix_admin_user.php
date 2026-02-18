<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

echo "=== Fixing Admin User ===\n\n";

// Get all users
$users = User::all();
echo "Total users: " . $users->count() . "\n\n";

// Update or create admin user
$user = User::where('username', 'admin')->first();

if ($user) {
    echo "Found existing user with username 'admin'\n";
    echo "Current data:\n";
    echo "  - ID: {$user->id}\n";
    echo "  - Username: {$user->username}\n";
    echo "  - Name: " . ($user->name ?? 'null') . "\n";
    echo "  - Role: " . ($user->role ?? 'null') . "\n";
    echo "  - Is Active: " . ($user->is_active ? '1' : '0') . "\n";
    echo "  - Password check (1234): " . (Hash::check('1234', $user->password) ? 'PASS' : 'FAIL') . "\n\n";
    
    // Update user - ใช้ DB::update เพื่อ bypass mutator และ casting
    $hashedPassword = Hash::make('1234');
    echo "Hashing password: 1234\n";
    echo "Hashed password (first 30 chars): " . substr($hashedPassword, 0, 30) . "...\n\n";
    
    $updated = DB::table('users')->where('id', $user->id)->update([
        'username' => 'admin',
        'password' => $hashedPassword,
        'name' => 'Admin',
        'role' => 'admin',
        'is_active' => 1,
        'updated_at' => now(),
    ]);
    
    echo "Update result: " . ($updated ? 'Success' : 'Failed') . "\n";
    
    // Refresh user from database
    $user = User::find($user->id);
    
    echo "User updated!\n";
} else {
    echo "No user found with username 'admin'\n";
    echo "Creating new user...\n";
    
    // Create user using DB facade to bypass mutator
    $userId = DB::table('users')->insertGetId([
        'username' => 'admin',
        'password' => Hash::make('1234'),
        'name' => 'Admin',
        'role' => 'admin',
        'is_active' => 1,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    $user = User::find($userId);
    
    echo "User created!\n";
}

echo "\n=== Verification ===\n";
$user = User::where('username', 'admin')->first();
if ($user) {
    echo "Username: {$user->username}\n";
    echo "Role: {$user->role}\n";
    echo "Is Active: " . ($user->is_active ? '1' : '0') . "\n";
    echo "Password check (1234): " . (Hash::check('1234', $user->password) ? '✓ PASS' : '✗ FAIL') . "\n";
    
    if (Hash::check('1234', $user->password) && $user->is_active) {
        echo "\n✓ User is ready for login!\n";
        echo "  Username: admin\n";
        echo "  Password: 1234\n";
    } else {
        echo "\n✗ User is NOT ready for login!\n";
    }
} else {
    echo "ERROR: User not found after creation!\n";
}
