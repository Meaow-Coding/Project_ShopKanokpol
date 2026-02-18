<?php
// create_admin_user.php
// Script to create or update admin user
// Run with: docker exec project_kanokpol_apache php create_admin_user.php

use App\Models\User;
use Illuminate\Support\Facades\Hash;

require __DIR__ . '/vendor/autoload.php';
$app = require __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

echo "=== Creating/Updating Admin User ===\n";

$username = 'admin';
$password = '1234';

// Check if user exists
$user = User::where('username', $username)->first();

if ($user) {
    echo "User '$username' found. Updating password...\n";
    $user->password = Hash::make($password);
    $user->role = 'admin'; // Ensure role is admin
    $user->is_active = true;
    $user->save();
    echo "✅ User '$username' updated successfully.\n";
} else {
    echo "User '$username' not found. Creating new user...\n";
    $user = new User();
    $user->name = 'Administrator';
    $user->username = $username;
    $user->password = Hash::make($password);
    $user->role = 'admin';
    $user->is_active = true;
    $user->save();
    echo "✅ User '$username' created successfully.\n";
}

echo "Username: $username\n";
echo "Password: $password\n";
echo "======================================\n";
