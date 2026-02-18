<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\User;
use Illuminate\Support\Facades\Hash;

// Find or create user
$user = User::first();

if ($user) {
    // Update existing user
    $user->username = 'admin';
    $user->password = Hash::make('1234');
    $user->name = 'Admin';
    $user->role = 'admin';
    $user->is_active = 1;
    $user->save();
    
    echo "User updated successfully!\n";
    echo "Username: {$user->username}\n";
    echo "Role: {$user->role}\n";
    echo "Is Active: " . ($user->is_active ? 'Yes' : 'No') . "\n";
    echo "Password: 1234\n";
} else {
    // Create new user
    $user = User::create([
        'username' => 'admin',
        'password' => Hash::make('1234'),
        'name' => 'Admin',
        'role' => 'admin',
        'is_active' => 1,
    ]);
    
    echo "User created successfully!\n";
    echo "Username: {$user->username}\n";
    echo "Role: {$user->role}\n";
    echo "Is Active: " . ($user->is_active ? 'Yes' : 'No') . "\n";
    echo "Password: 1234\n";
}

// Verify password
if (Hash::check('1234', $user->password)) {
    echo "\n✓ Password verification: SUCCESS\n";
} else {
    echo "\n✗ Password verification: FAILED\n";
}
