<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(\Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use App\Models\User;

echo "=== Testing Login Password ===\n\n";

// Step 1: Delete existing admin user
echo "Step 1: Deleting existing admin user...\n";
$deleted = DB::table('users')->where('username', 'admin')->delete();
echo "Deleted {$deleted} user(s)\n\n";

// Step 2: Create new admin user with password 1234
echo "Step 2: Creating new admin user...\n";
$hashedPassword = Hash::make('1234');
echo "Password '1234' hashed to: " . substr($hashedPassword, 0, 30) . "...\n";
echo "Full hash: {$hashedPassword}\n\n";

$userId = DB::table('users')->insertGetId([
    'username' => 'admin',
    'password' => $hashedPassword,
    'name' => 'Admin',
    'role' => 'admin',
    'is_active' => 1,
    'created_at' => now(),
    'updated_at' => now(),
]);

echo "User created with ID: {$userId}\n\n";

// Step 3: Verify password
echo "Step 3: Verifying password...\n";
$user = DB::table('users')->where('id', $userId)->first();
$test1 = Hash::check('1234', $user->password);
echo "Hash::check('1234', stored password): " . ($test1 ? '✅ PASS' : '❌ FAIL') . "\n\n";

// Step 4: Test with User model
echo "Step 4: Testing with User model...\n";
$modelUser = User::find($userId);
$rawPassword = DB::table('users')->where('id', $modelUser->id)->value('password');
$test2 = Hash::check('1234', $rawPassword);
echo "Hash::check('1234', raw password from DB): " . ($test2 ? '✅ PASS' : '❌ FAIL') . "\n\n";

// Step 5: Test wrong passwords
echo "Step 5: Testing wrong passwords (should all fail)...\n";
$wrongPasswords = ['12345', 'admin', 'password'];
foreach ($wrongPasswords as $wrong) {
    $result = Hash::check($wrong, $rawPassword);
    echo "  Hash::check('{$wrong}', ...): " . ($result ? '❌ PASS (unexpected!)' : '✅ FAIL (expected)') . "\n";
}

echo "\n=== Summary ===\n";
if ($test1 && $test2) {
    echo "✅ Password hash is correct!\n";
    echo "✅ Login should work with:\n";
    echo "   Username: admin\n";
    echo "   Password: 1234\n";
} else {
    echo "❌ Password hash check failed!\n";
}
