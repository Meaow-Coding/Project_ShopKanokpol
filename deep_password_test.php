<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

echo "=== Deep Password Test ===\n\n";

// 1. Check database column type
echo "1. Checking database column type...\n";
$columns = DB::select("SHOW COLUMNS FROM users WHERE Field = 'password'");
if (!empty($columns)) {
    $column = $columns[0];
    echo "   Column Type: {$column->Type}\n";
    echo "   Null: {$column->Null}\n";
    echo "   Key: {$column->Key}\n";
    echo "   Default: " . ($column->Default ?? 'NULL') . "\n";
    echo "   Extra: {$column->Extra}\n";
    
    // Check if column is too short
    if (preg_match('/varchar\((\d+)\)/', $column->Type, $matches)) {
        $maxLength = (int)$matches[1];
        echo "   ⚠️ Column is VARCHAR({$maxLength}) - bcrypt needs 60 characters\n";
        if ($maxLength < 60) {
            echo "   ❌ Column is too short! Need to alter table.\n";
        }
    }
} else {
    echo "   ❌ Column not found!\n";
}
echo "\n";

// 2. Check current hash in database
echo "2. Checking current hash in database...\n";
$user = DB::table('users')->where('username', 'admin')->first();
if ($user) {
    echo "   User ID: {$user->id}\n";
    echo "   Hash: {$user->password}\n";
    echo "   Hash Length: " . strlen($user->password) . "\n";
    echo "   Hash Bytes: " . strlen($user->password) . " bytes\n";
    
    // Check for hidden characters
    $hashBytes = [];
    for ($i = 0; $i < strlen($user->password); $i++) {
        $char = $user->password[$i];
        $ord = ord($char);
        if ($ord < 32 || $ord > 126) {
            $hashBytes[] = "Position {$i}: ord({$ord})";
        }
    }
    if (!empty($hashBytes)) {
        echo "   ⚠️ Found non-printable characters:\n";
        foreach ($hashBytes as $byte) {
            echo "      {$byte}\n";
        }
    } else {
        echo "   ✅ All characters are printable\n";
    }
    
    // Test current hash
    $test1 = Hash::check('1234', $user->password);
    echo "   Test Hash::check('1234', current): " . ($test1 ? '✅ PASS' : '❌ FAIL') . "\n";
} else {
    echo "   ❌ User not found!\n";
}
echo "\n";

// 3. Create new hash and test
echo "3. Creating new hash from '1234'...\n";
$newHash = Hash::make('1234');
echo "   New Hash: {$newHash}\n";
echo "   New Hash Length: " . strlen($newHash) . "\n";

// Test new hash immediately
$test2 = Hash::check('1234', $newHash);
echo "   Test Hash::check('1234', new): " . ($test2 ? '✅ PASS' : '❌ FAIL') . "\n";
echo "\n";

// 4. Update database and verify
if ($test2 && $user) {
    echo "4. Updating database...\n";
    $updated = DB::table('users')
        ->where('id', $user->id)
        ->update(['password' => $newHash]);
    echo "   Update result: " . ($updated ? "✅ Success" : "❌ Failed") . "\n";
    
    // Read back immediately
    $updatedUser = DB::table('users')->where('id', $user->id)->first();
    echo "   Stored Hash: {$updatedUser->password}\n";
    echo "   Stored Hash Length: " . strlen($updatedUser->password) . "\n";
    
    // Compare
    $same = ($newHash === $updatedUser->password);
    echo "   Hash matches original: " . ($same ? '✅ YES' : '❌ NO') . "\n";
    
    if (!$same) {
        echo "   ⚠️ Hash was modified during storage!\n";
        echo "   Original: {$newHash}\n";
        echo "   Stored:   {$updatedUser->password}\n";
        
        // Find differences
        $minLen = min(strlen($newHash), strlen($updatedUser->password));
        for ($i = 0; $i < $minLen; $i++) {
            if ($newHash[$i] !== $updatedUser->password[$i]) {
                echo "   First difference at position {$i}: '{$newHash[$i]}' vs '{$updatedUser->password[$i]}'\n";
                break;
            }
        }
    }
    
    // Test stored hash
    $test3 = Hash::check('1234', $updatedUser->password);
    echo "   Test Hash::check('1234', stored): " . ($test3 ? '✅ PASS' : '❌ FAIL') . "\n";
    echo "\n";
    
    // 5. Test with different methods
    echo "5. Testing with different retrieval methods...\n";
    $method1 = DB::table('users')->where('id', $user->id)->value('password');
    $test4 = Hash::check('1234', $method1);
    echo "   Method 1 (DB::value): " . ($test4 ? '✅ PASS' : '❌ FAIL') . "\n";
    
    $method2 = DB::selectOne("SELECT password FROM users WHERE id = ?", [$user->id]);
    $test5 = Hash::check('1234', $method2->password);
    echo "   Method 2 (DB::selectOne): " . ($test5 ? '✅ PASS' : '❌ FAIL') . "\n";
    
    $method3 = DB::table('users')->where('id', $user->id)->first()->password;
    $test6 = Hash::check('1234', $method3);
    echo "   Method 3 (DB::first): " . ($test6 ? '✅ PASS' : '❌ FAIL') . "\n";
    echo "\n";
}

// 6. Check Laravel Hash configuration
echo "6. Checking Laravel Hash configuration...\n";
$hashDriver = config('hashing.driver', 'bcrypt');
echo "   Hash Driver: {$hashDriver}\n";

if ($hashDriver === 'bcrypt') {
    $rounds = config('hashing.bcrypt.rounds', 10);
    echo "   Bcrypt Rounds: {$rounds}\n";
}

echo "\n";

// 7. Test with password_verify directly
echo "7. Testing with PHP password_verify() directly...\n";
if ($user) {
    $test7 = password_verify('1234', $user->password);
    echo "   password_verify('1234', stored): " . ($test7 ? '✅ PASS' : '❌ FAIL') . "\n";
    
    if ($test2) {
        $test8 = password_verify('1234', $newHash);
        echo "   password_verify('1234', new): " . ($test8 ? '✅ PASS' : '❌ FAIL') . "\n";
    }
}

echo "\n=== Summary ===\n";
if ($test2 && isset($test3) && $test3) {
    echo "✅ Password hash is working correctly!\n";
    echo "   Username: admin\n";
    echo "   Password: 1234\n";
} else {
    echo "❌ Password hash is NOT working correctly!\n";
    if (!$test2) {
        echo "   - New hash creation failed\n";
    }
    if (isset($test3) && !$test3) {
        echo "   - Stored hash verification failed\n";
    }
}
