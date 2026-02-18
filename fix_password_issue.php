<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

echo "=== Fixing Password Issue ===\n\n";

// Get current user
$user = DB::table('users')->where('username', 'admin')->first();

if (!$user) {
    echo "Creating new user...\n";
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
    $user = DB::table('users')->where('id', $userId)->first();
}

echo "Current user:\n";
echo "  ID: {$user->id}\n";
echo "  Username: {$user->username}\n";
echo "  Password hash length: " . strlen($user->password) . "\n";
echo "  Password hash: {$user->password}\n\n";

// Test current hash
echo "Testing current hash:\n";
$test1 = Hash::check('1234', $user->password);
echo "  Hash::check('1234', current hash): " . ($test1 ? '✅ PASS' : '❌ FAIL') . "\n\n";

if (!$test1) {
    echo "Current hash is invalid. Creating new hash...\n\n";
    
    // Create new hash
    $newHash = Hash::make('1234');
    echo "New hash: {$newHash}\n";
    echo "New hash length: " . strlen($newHash) . "\n\n";
    
    // Test new hash before saving
    $test2 = Hash::check('1234', $newHash);
    echo "Testing new hash before saving:\n";
    echo "  Hash::check('1234', new hash): " . ($test2 ? '✅ PASS' : '❌ FAIL') . "\n\n";
    
    if ($test2) {
        // Update password
        $updated = DB::table('users')
            ->where('id', $user->id)
            ->update([
                'password' => $newHash,
                'updated_at' => now(),
            ]);
        
        echo "Password updated: " . ($updated ? "✅ Success" : "❌ Failed") . "\n\n";
        
        // Verify after update
        $updatedUser = DB::table('users')->where('id', $user->id)->first();
        $test3 = Hash::check('1234', $updatedUser->password);
        echo "Verifying after update:\n";
        echo "  Hash::check('1234', updated password): " . ($test3 ? '✅ PASS' : '❌ FAIL') . "\n";
        echo "  Updated password hash: {$updatedUser->password}\n";
        echo "  Updated password hash length: " . strlen($updatedUser->password) . "\n\n";
        
        if ($test3) {
            echo "✅ Password is now correct! Login should work.\n";
            echo "   Username: admin\n";
            echo "   Password: 1234\n";
        } else {
            echo "❌ Password update failed!\n";
        }
    } else {
        echo "❌ New hash is also invalid! There may be an issue with Hash::make()\n";
    }
} else {
    echo "✅ Current hash is valid! The issue may be elsewhere.\n";
    echo "   Check LoginController for issues with password checking.\n";
}
