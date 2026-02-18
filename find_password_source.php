<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

echo "=== Finding Password Source ===\n\n";

// ดึง hash จาก database
$user = DB::table('users')->where('username', 'admin')->first();

if (!$user) {
    echo "❌ User not found!\n";
    exit(1);
}

$dbHash = $user->password;
echo "Hash from database: {$dbHash}\n";
echo "Hash length: " . strlen($dbHash) . "\n\n";

// ทดสอบ password หลายๆ ตัว
echo "Testing common passwords...\n\n";

$commonPasswords = [
    '1234',
    '12345',
    'admin',
    'password',
    'Password',
    'PASSWORD',
    '123',
    '123456',
    'admin123',
    '12345678',
    'qwerty',
    'abc123',
    'monkey',
    '1234567',
    'letmein',
    'trustno1',
    'dragon',
    'baseball',
    'iloveyou',
    'master',
    'sunshine',
    'ashley',
    'bailey',
    'passw0rd',
    'shadow',
    '123123',
    '654321',
    'superman',
    'qazwsx',
    'michael',
    'football',
    'welcome',
    'jesus',
    'ninja',
    'mustang',
    'password1',
    'admin1234',
    'root',
    'toor',
    '',
];

$found = false;
foreach ($commonPasswords as $password) {
    $test = Hash::check($password, $dbHash);
    if ($test) {
        echo "✅ FOUND! Password is: '{$password}'\n";
        $found = true;
        break;
    }
}

if (!$found) {
    echo "❌ Password not found in common passwords list.\n";
    echo "Hash might be created from:\n";
    echo "  1. A custom password\n";
    echo "  2. A random string\n";
    echo "  3. An old password that was changed\n";
    echo "  4. A default password from seeder/migration\n\n";
    
    // ตรวจสอบ seeders/migrations
    echo "Checking for seeders/migrations...\n";
    $seederFiles = glob('database/seeders/*.php');
    $migrationFiles = glob('database/migrations/*.php');
    
    echo "Seeder files found: " . count($seederFiles) . "\n";
    echo "Migration files found: " . count($migrationFiles) . "\n\n";
    
    // ตรวจสอบ UserSeeder
    if (file_exists('database/seeders/UserSeeder.php')) {
        echo "Found UserSeeder.php - checking content...\n";
        $content = file_get_contents('database/seeders/UserSeeder.php');
        if (preg_match('/password.*=.*[\'"]([^\'"]+)[\'"]/', $content, $matches)) {
            echo "  Found password in seeder: {$matches[1]}\n";
            $test = Hash::check($matches[1], $dbHash);
            echo "  Test: " . ($test ? '✅ PASS' : '❌ FAIL') . "\n";
        }
    }
}

echo "\n=== Summary ===\n";
if ($found) {
    echo "Hash was created from a common password.\n";
} else {
    echo "Hash source unknown. Need to recreate with '1234'.\n";
}
