<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

// Force output
ob_start();

echo "=== Updating Password Hash ===\n\n";

// Get user
$user = DB::table('users')->where('username', 'admin')->first();

if (!$user) {
    echo "ERROR: User not found\n";
    exit(1);
}

echo "Step 1: Current hash\n";
echo "  Hash: {$user->password}\n";
$test1 = Hash::check('1234', $user->password);
echo "  Test: " . ($test1 ? 'PASS' : 'FAIL') . "\n\n";

if (!$test1) {
    echo "Step 2: Creating new hash\n";
    $newHash = Hash::make('1234');
    echo "  New hash: {$newHash}\n";
    $test2 = Hash::check('1234', $newHash);
    echo "  Test: " . ($test2 ? 'PASS' : 'FAIL') . "\n\n";
    
    if ($test2) {
        echo "Step 3: Updating database\n";
        $result = DB::table('users')
            ->where('id', $user->id)
            ->update(['password' => $newHash]);
        echo "  Result: " . ($result ? "Updated" : "Failed") . "\n\n";
        
        echo "Step 4: Verifying\n";
        $updated = DB::table('users')->where('id', $user->id)->first();
        echo "  Stored hash: {$updated->password}\n";
        $test3 = Hash::check('1234', $updated->password);
        echo "  Test: " . ($test3 ? 'PASS' : 'FAIL') . "\n\n";
        
        if ($test3) {
            echo "SUCCESS! Password updated.\n";
            echo "Username: admin\n";
            echo "Password: 1234\n";
        }
    }
} else {
    echo "Hash is already correct!\n";
}

$output = ob_get_clean();
echo $output;
file_put_contents('update_password_output.txt', $output);
