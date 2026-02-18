<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Config;

class CreateAdminUser extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'user:create-admin {--host=db : Database host (default: db for Docker, use 127.0.0.1 for local)}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Create or update the first user to admin (username: admin, password: 1234)';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('=== Creating Admin User ===');
        
        // Override DB_HOST if needed (for local execution when .env has different host)
        $dbHost = $this->option('host');
        $currentHost = config('database.connections.mysql.host');
        
        if ($currentHost !== $dbHost) {
            $this->info("Overriding DB_HOST from '{$currentHost}' to '{$dbHost}'...");
            Config::set('database.connections.mysql.host', $dbHost);
            // Clear connection to force reconnect with new host
            DB::purge('mysql');
        }
        
        try {
            // Test database connection
            DB::connection()->getPdo();
            $this->info("✓ Database connection successful (Host: " . config('database.connections.mysql.host') . ")");
        } catch (\Exception $e) {
            $this->error("✗ Database connection failed: " . $e->getMessage());
            $this->warn("\nTip: If you're running locally (not Docker), try:");
            $this->line("   php artisan user:create-admin --host=127.0.0.1");
            $this->line("\nOr if using Docker, make sure containers are running:");
            $this->line("   docker-compose up -d");
            return Command::FAILURE;
        }
        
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
                
                $this->info("✓ Admin user updated (ID: {$adminUser->id})");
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
                    
                    $this->info("✓ First user updated to admin (ID: {$firstUser->id})");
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
                    
                    $this->info("✓ New admin user created (ID: {$userId})");
                    $user = DB::table('users')->where('id', $userId)->first();
                }
            }
            
            // Verify
            $this->info("\n=== Verification ===");
            $this->line("ID: {$user->id}");
            $this->line("Username: {$user->username}");
            $this->line("Name: " . ($user->name ?? 'null'));
            $this->line("Role: " . ($user->role ?? 'null'));
            $this->line("Is Active: " . ($user->is_active ? '1' : '0'));
            
            // Test password
            $passwordCheck = Hash::check('1234', $user->password);
            $this->line("Password check (1234): " . ($passwordCheck ? '✓ PASS' : '✗ FAIL'));
            
            if ($passwordCheck && $user->is_active) {
                $this->info("\n✓ User is ready for login!");
                $this->line("  Username: admin");
                $this->line("  Password: 1234");
                return Command::SUCCESS;
            } else {
                $this->error("\n✗ User is NOT ready for login!");
                return Command::FAILURE;
            }
            
        } catch (\Exception $e) {
            $this->error("\n✗ Error: " . $e->getMessage());
            $this->error("Stack trace:\n" . $e->getTraceAsString());
            return Command::FAILURE;
        }
    }
}
