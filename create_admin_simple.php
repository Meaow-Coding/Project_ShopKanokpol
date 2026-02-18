<?php

// Simple script to create admin user
// Usage: php create_admin_simple.php

require __DIR__.'/vendor/autoload.php';

// Override DB_HOST for local execution
putenv('DB_HOST=127.0.0.1');
$_ENV['DB_HOST'] = '127.0.0.1';

$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(\Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

echo "=== Creating Admin User ===\n";

try {
    // Check if admin user exists
    $adminUser = DB::table('users')->where('username', 'admin')->first();
    
    $hashedPassword = Hash::make('1234');
    
    if ($adminUser) {
        // Update existing admin user
        DB::table('users')
            ->where('id', $adminUser->id)
            ->update([
                'password' => $hashedPassword,
                'name' => 'Admin',
                'role' => 'admin',
                'is_active' => 1,
                'updated_at' => now(),
            ]);
        
        echo "✓ Admin user updated (ID: {$adminUser->id})\n";
        $user = DB::table('users')->where('id', $adminUser->id)->first();
    } else {
        // Check if there's a first user
        $firstUser = DB::table('users')->orderBy('id')->first();
        
        if ($firstUser) {
            // Update first user to admin
            DB::table('users')
                ->where('id', $firstUser->id)
                ->update([
                    'username' => 'admin',
                    'password' => $hashedPassword,
                    'name' => 'Admin',
                    'role' => 'admin',
                    'is_active' => 1,
                    'updated_at' => now(),
                ]);
            
            echo "✓ First user updated to admin (ID: {$firstUser->id})\n";
            $user = DB::table('users')->where('id', $firstUser->id)->first();
        } else {
            // Create new admin user
            $userId = DB::table('users')->insertGetId([
                'username' => 'admin',
                'password' => $hashedPassword,
                'name' => 'Admin',
                'role' => 'admin',
                'is_active' => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            
            echo "✓ New admin user created (ID: {$userId})\n";
            $user = DB::table('users')->where('id', $userId)->first();
        }
    }
    
    // Verify
    echo "\n=== Verification ===\n";
    echo "ID: {$user->id}\n";
    echo "Username: {$user->username}\n";
    echo "Name: " . ($user->name ?? 'null') . "\n";
    echo "Role: " . ($user->role ?? 'null') . "\n";
    echo "Is Active: " . ($user->is_active ? '1' : '0') . "\n";
    
    // Test password
    $passwordCheck = Hash::check('1234', $user->password);
    echo "Password check (1234): " . ($passwordCheck ? '✓ PASS' : '✗ FAIL') . "\n";
    
    if ($passwordCheck && $user->is_active) {
        echo "\n✓ User is ready for login!\n";
        echo "  Username: admin\n";
        echo "  Password: 1234\n";
    } else {
        echo "\n✗ User is NOT ready for login!\n";
    }
    
} catch (Exception $e) {
    echo "\n✗ Error: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
    exit(1);
}
