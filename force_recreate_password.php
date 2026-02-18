<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

echo "=== Force Recreate Password ===\n\n";

// Get user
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

echo "Current user ID: {$user->id}\n";
echo "Current hash: {$user->password}\n";
echo "Current hash length: " . strlen($user->password) . "\n";

// Test current hash
$testCurrent = Hash::check('1234', $user->password);
echo "Current hash test: " . ($testCurrent ? '✅ PASS' : '❌ FAIL') . "\n\n";

if (!$testCurrent) {
    echo "Current hash is invalid. Creating new hash from '1234'...\n\n";
    
    // Create new hash and verify it works BEFORE saving
    $newHash = null;
    $attempts = 0;
    
    while (!$newHash && $attempts < 5) {
        $attempts++;
        $testHash = Hash::make('1234');
        $testResult = Hash::check('1234', $testHash);
        
        echo "Attempt #{$attempts}:\n";
        echo "  Hash: {$testHash}\n";
        echo "  Length: " . strlen($testHash) . "\n";
        echo "  Test: " . ($testResult ? '✅ VALID' : '❌ INVALID') . "\n";
        
        if ($testResult) {
            $newHash = $testHash;
            echo "  ✅ Found valid hash!\n";
            break;
        }
        echo "\n";
    }
    
    if ($newHash) {
        echo "\nUpdating password in database...\n";
        $updated = DB::table('users')
            ->where('id', $user->id)
            ->update([
                'password' => $newHash,
                'updated_at' => now(),
            ]);
        
        echo "Update result: " . ($updated ? "✅ Success" : "❌ Failed") . "\n\n";
        
        // Verify immediately after update
        $updatedUser = DB::table('users')->where('id', $user->id)->first();
        echo "Verification:\n";
        echo "  Stored hash: {$updatedUser->password}\n";
        echo "  Hash length: " . strlen($updatedUser->password) . "\n";
        
        // Test multiple ways
        $test1 = Hash::check('1234', $updatedUser->password);
        echo "  Test 1 (direct): " . ($test1 ? '✅ PASS' : '❌ FAIL') . "\n";
        
        $rawPassword = DB::table('users')->where('id', $user->id)->value('password');
        $test2 = Hash::check('1234', $rawPassword);
        echo "  Test 2 (via DB::value): " . ($test2 ? '✅ PASS' : '❌ FAIL') . "\n";
        
        $trimmed = trim($rawPassword);
        $test3 = Hash::check('1234', $trimmed);
        echo "  Test 3 (trimmed): " . ($test3 ? '✅ PASS' : '❌ FAIL') . "\n";
        
        if (strlen($trimmed) > 60) {
            $truncated = substr($trimmed, 0, 60);
            $test4 = Hash::check('1234', $truncated);
            echo "  Test 4 (truncated to 60): " . ($test4 ? '✅ PASS' : '❌ FAIL') . "\n";
        }
        
        echo "\n";
        
        if ($test1 || $test2 || $test3) {
            echo "✅ Password is now correct! Login should work.\n";
            echo "   Username: admin\n";
            echo "   Password: 1234\n";
        } else {
            echo "❌ Password update failed! All tests failed.\n";
            echo "   This may indicate a problem with Hash::check() or the database.\n";
        }
    } else {
        echo "\n❌ Could not generate valid hash after {$attempts} attempts!\n";
        echo "   There may be an issue with Hash::make() or Hash::check().\n";
    }
} else {
    echo "✅ Current hash is valid! The issue may be in LoginController.\n";
}
