<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

echo "=== Recreating Password Correctly ===\n\n";

// Get current user
$user = DB::table('users')->where('username', 'admin')->first();

if (!$user) {
    echo "User not found. Creating new user...\n\n";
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
echo "Current hash test (1234): " . ($testCurrent ? '✅ PASS' : '❌ FAIL') . "\n\n";

if (!$testCurrent) {
    echo "Current hash is invalid. Creating new hash...\n\n";
    
    // Create multiple hashes and test them
    echo "Creating 3 new hashes and testing:\n";
    $validHash = null;
    
    for ($i = 1; $i <= 3; $i++) {
        $newHash = Hash::make('1234');
        $test = Hash::check('1234', $newHash);
        echo "  Hash #{$i}: " . ($test ? '✅ VALID' : '❌ INVALID') . "\n";
        echo "    Hash: {$newHash}\n";
        echo "    Length: " . strlen($newHash) . "\n";
        
        if ($test && !$validHash) {
            $validHash = $newHash;
        }
    }
    
    if ($validHash) {
        echo "\nUsing valid hash to update user...\n";
        $updated = DB::table('users')
            ->where('id', $user->id)
            ->update([
                'password' => $validHash,
                'updated_at' => now(),
            ]);
        
        echo "Update result: " . ($updated ? "✅ Success" : "❌ Failed") . "\n\n";
        
        // Verify after update
        $updatedUser = DB::table('users')->where('id', $user->id)->first();
        $testAfter = Hash::check('1234', $updatedUser->password);
        
        echo "Verification after update:\n";
        echo "  Hash: {$updatedUser->password}\n";
        echo "  Hash length: " . strlen($updatedUser->password) . "\n";
        echo "  Hash::check('1234', updated password): " . ($testAfter ? '✅ PASS' : '❌ FAIL') . "\n\n";
        
        if ($testAfter) {
            echo "✅ Password is now correct! Login should work.\n";
            echo "   Username: admin\n";
            echo "   Password: 1234\n";
        } else {
            echo "❌ Password update failed! There may be an issue with the database.\n";
        }
    } else {
        echo "\n❌ All generated hashes are invalid! There may be an issue with Hash::make() or Hash::check()\n";
    }
} else {
    echo "✅ Current hash is valid! The issue may be in LoginController.\n";
}
