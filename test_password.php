<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use App\Models\User;

echo "=== Testing Password ===\n\n";

// Get user from database directly
$dbUser = DB::table('users')->where('username', 'admin')->first();

if (!$dbUser) {
    echo "ERROR: No user found with username 'admin'\n";
    exit(1);
}

echo "User found:\n";
echo "  ID: {$dbUser->id}\n";
echo "  Username: {$dbUser->username}\n";
echo "  Is Active: " . ($dbUser->is_active ? '1' : '0') . "\n";
echo "  Password hash (first 30 chars): " . substr($dbUser->password, 0, 30) . "...\n";
echo "  Password hash length: " . strlen($dbUser->password) . "\n\n";

// Test 1: Hash::check with raw password from DB
echo "Test 1: Hash::check('1234', raw DB password)\n";
$test1 = Hash::check('1234', $dbUser->password);
echo "  Result: " . ($test1 ? '✓ PASS' : '✗ FAIL') . "\n\n";

// Test 2: Get user via Model
echo "Test 2: Get user via User Model\n";
$modelUser = User::where('username', 'admin')->first();
if ($modelUser) {
    echo "  Model password (first 30 chars): " . substr($modelUser->password, 0, 30) . "...\n";
    echo "  Model password length: " . strlen($modelUser->password) . "\n";
    $test2 = Hash::check('1234', $modelUser->password);
    echo "  Hash::check('1234', model password): " . ($test2 ? '✓ PASS' : '✗ FAIL') . "\n\n";
}

// Test 3: Compare passwords
echo "Test 3: Compare DB password vs Model password\n";
if ($modelUser) {
    $same = ($dbUser->password === $modelUser->password);
    echo "  Are they the same: " . ($same ? '✓ YES' : '✗ NO') . "\n\n";
}

// Test 4: Create new hash and compare
echo "Test 4: Create new hash for '1234'\n";
$newHash = Hash::make('1234');
echo "  New hash (first 30 chars): " . substr($newHash, 0, 30) . "...\n";
$test4 = Hash::check('1234', $newHash);
echo "  Hash::check('1234', new hash): " . ($test4 ? '✓ PASS' : '✗ FAIL') . "\n\n";

// Test 5: Try to verify with different passwords
echo "Test 5: Try wrong passwords\n";
$wrongPasswords = ['12345', 'admin', 'password', ''];
foreach ($wrongPasswords as $wrong) {
    $result = Hash::check($wrong, $dbUser->password);
    echo "  Hash::check('{$wrong}', ...): " . ($result ? '✓ PASS (unexpected!)' : '✗ FAIL (expected)') . "\n";
}
