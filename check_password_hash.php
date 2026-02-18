<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use App\Models\User;

echo "=== Password Hash Check ===\n\n";

// Get user from database directly
$dbUser = DB::table('users')->where('username', 'admin')->first();

if (!$dbUser) {
    echo "❌ ERROR: No user found with username 'admin'\n";
    echo "Creating new user...\n\n";
    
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
    
    echo "✅ User created with ID: {$userId}\n";
    $dbUser = DB::table('users')->where('id', $userId)->first();
}

echo "User Info:\n";
echo "  ID: {$dbUser->id}\n";
echo "  Username: {$dbUser->username}\n";
echo "  Is Active: " . ($dbUser->is_active ? '1' : '0') . "\n";
echo "  Password hash length: " . strlen($dbUser->password) . "\n";
echo "  Password hash (first 30 chars): " . substr($dbUser->password, 0, 30) . "...\n";
echo "  Password hash (full): {$dbUser->password}\n\n";

// Test 1: Hash::check with raw password from DB
echo "Test 1: Hash::check('1234', raw DB password)\n";
$test1 = Hash::check('1234', $dbUser->password);
echo "  Result: " . ($test1 ? '✅ PASS' : '❌ FAIL') . "\n\n";

// Test 2: Create new hash and test
echo "Test 2: Create new hash for '1234'\n";
$newHash = Hash::make('1234');
echo "  New hash (first 30 chars): " . substr($newHash, 0, 30) . "...\n";
$test2 = Hash::check('1234', $newHash);
echo "  Hash::check('1234', new hash): " . ($test2 ? '✅ PASS' : '❌ FAIL') . "\n\n";

// Test 3: Compare old hash vs new hash
echo "Test 3: Compare stored hash vs new hash\n";
$same = ($dbUser->password === $newHash);
echo "  Are they the same: " . ($same ? '✅ YES' : '⚠️ NO (this is normal - bcrypt creates different hashes each time)' . "\n\n");

// Test 4: Get user via Model and check
echo "Test 4: Get user via User Model\n";
$modelUser = User::where('username', 'admin')->first();
if ($modelUser) {
    echo "  Model password (first 30 chars): " . substr($modelUser->password, 0, 30) . "...\n";
    echo "  Model password length: " . strlen($modelUser->password) . "\n";
    
    // Compare DB password vs Model password
    $same = ($dbUser->password === $modelUser->password);
    echo "  DB password === Model password: " . ($same ? '✅ YES' : '❌ NO') . "\n";
    
    $test4 = Hash::check('1234', $modelUser->password);
    echo "  Hash::check('1234', model password): " . ($test4 ? '✅ PASS' : '❌ FAIL') . "\n\n";
}

// Test 5: Simulate login check (same as LoginController)
echo "Test 5: Simulate LoginController check\n";
$rawPassword = DB::table('users')->where('id', $dbUser->id)->value('password');
echo "  Raw password from DB (first 30 chars): " . substr($rawPassword, 0, 30) . "...\n";
$test5 = Hash::check('1234', $rawPassword);
echo "  Hash::check('1234', rawPassword): " . ($test5 ? '✅ PASS' : '❌ FAIL') . "\n\n";

// Test 6: Try wrong passwords
echo "Test 6: Try wrong passwords (should all fail)\n";
$wrongPasswords = ['12345', 'admin', 'password', '123', ''];
foreach ($wrongPasswords as $wrong) {
    $result = Hash::check($wrong, $dbUser->password);
    echo "  Hash::check('{$wrong}', ...): " . ($result ? '❌ PASS (unexpected!)' : '✅ FAIL (expected)') . "\n";
}

echo "\n=== Summary ===\n";
if ($test1 && $test5) {
    echo "✅ Password hash is correct! Login should work.\n";
} else {
    echo "❌ Password hash check failed! Need to recreate user.\n";
    echo "\nRun: php recreate_admin_user.php\n";
}
