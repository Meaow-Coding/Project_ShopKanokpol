<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Config;

class CheckDatabaseConnection extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'db:check {--host=} {--port=}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'ตรวจสอบการเชื่อมต่อฐานข้อมูล';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('🔍 กำลังตรวจสอบการเชื่อมต่อฐานข้อมูล...');
        $this->newLine();

        // อ่านค่าจาก .env
        $currentConnection = config('database.default');
        $currentHost = config("database.connections.{$currentConnection}.host");
        $currentPort = config("database.connections.{$currentConnection}.port");
        $currentDatabase = config("database.connections.{$currentConnection}.database");
        $currentUsername = config("database.connections.{$currentConnection}.username");

        $this->line("📋 การตั้งค่าปัจจุบัน:");
        $this->line("   Connection: {$currentConnection}");
        $this->line("   Host: {$currentHost}");
        $this->line("   Port: {$currentPort}");
        $this->line("   Database: {$currentDatabase}");
        $this->line("   Username: {$currentUsername}");
        $this->newLine();

        // ตรวจสอบ host ที่ระบุ (ถ้ามี)
        $testHost = $this->option('host');
        $testPort = $this->option('port');

        if ($testHost || $testPort) {
            $this->testConnection($testHost ?: $currentHost, $testPort ?: $currentPort);
        } else {
            // ตรวจสอบในหลายกรณี
            $testCases = [
                ['host' => $currentHost, 'port' => $currentPort, 'desc' => "การตั้งค่าปัจจุบัน ({$currentHost}:{$currentPort})"],
                ['host' => 'db', 'port' => 3306, 'desc' => 'Docker Network (db:3306)'],
                ['host' => '127.0.0.1', 'port' => 33306, 'desc' => 'Localhost via Docker Port (127.0.0.1:33306)'],
                ['host' => '127.0.0.1', 'port' => 3306, 'desc' => 'Localhost Native (127.0.0.1:3306)'],
                ['host' => 'localhost', 'port' => 33306, 'desc' => 'Localhost via Docker Port (localhost:33306)'],
                ['host' => 'localhost', 'port' => 3306, 'desc' => 'Localhost Native (localhost:3306)'],
            ];

            $successfulConnections = [];

            foreach ($testCases as $testCase) {
                if ($this->testConnection($testCase['host'], $testCase['port'], $testCase['desc'])) {
                    $successfulConnections[] = $testCase;
                }
            }

            $this->newLine();
            
            if (empty($successfulConnections)) {
                $this->error('❌ ไม่พบการเชื่อมต่อฐานข้อมูลที่ใช้งานได้');
                $this->newLine();
                $this->warn('💡 คำแนะนำ:');
                $this->line('   1. ตรวจสอบว่า Docker containers กำลังทำงานอยู่:');
                $this->line('      docker-compose ps');
                $this->line('   2. เริ่ม Docker containers:');
                $this->line('      docker-compose up -d');
                $this->line('   3. ตรวจสอบ database container:');
                $this->line('      docker-compose logs db');
                $this->line('   4. ตรวจสอบไฟล์ .env ว่าการตั้งค่าถูกต้อง');
                return Command::FAILURE;
            } else {
                $this->info('✅ พบการเชื่อมต่อที่ใช้งานได้ ' . count($successfulConnections) . ' กรณี:');
                foreach ($successfulConnections as $conn) {
                    $this->line("   ✓ {$conn['desc']} ({$conn['host']}:{$conn['port']})");
                }
                return Command::SUCCESS;
            }
        }

        return Command::SUCCESS;
    }

    /**
     * ทดสอบการเชื่อมต่อฐานข้อมูล
     */
    private function testConnection($host, $port, $description = null)
    {
        $desc = $description ?: "{$host}:{$port}";
        
        try {
            // เปลี่ยน host และ port ชั่วคราว
            $originalHost = config('database.connections.mysql.host');
            $originalPort = config('database.connections.mysql.port');
            
            Config::set('database.connections.mysql.host', $host);
            Config::set('database.connections.mysql.port', $port);
            
            // Clear connection เพื่อ reconnect
            DB::purge('mysql');
            
            // ทดสอบการเชื่อมต่อ
            $pdo = DB::connection('mysql')->getPdo();
            
            // ดึงข้อมูล version
            $version = $pdo->query('SELECT VERSION()')->fetchColumn();
            
            // ดึงข้อมูล database name
            $dbName = config('database.connections.mysql.database');
            
            // ตรวจสอบว่ามีตารางหรือไม่
            $tables = DB::select("SHOW TABLES");
            $tableCount = count($tables);
            
            // คืนค่าการตั้งค่าเดิม
            Config::set('database.connections.mysql.host', $originalHost);
            Config::set('database.connections.mysql.port', $originalPort);
            DB::purge('mysql');
            
            $this->info("✅ {$desc}");
            $this->line("      Host: {$host}:{$port}");
            $this->line("      Database: {$dbName}");
            $this->line("      Version: {$version}");
            $this->line("      Tables: {$tableCount} ตาราง");
            
            return true;
            
        } catch (\Exception $e) {
            // คืนค่าการตั้งค่าเดิม
            try {
                Config::set('database.connections.mysql.host', $originalHost ?? config('database.connections.mysql.host'));
                Config::set('database.connections.mysql.port', $originalPort ?? config('database.connections.mysql.port'));
                DB::purge('mysql');
            } catch (\Exception $e2) {
                // Ignore
            }
            
            $errorMsg = $e->getMessage();
            if (strpos($errorMsg, 'getaddrinfo') !== false || strpos($errorMsg, 'No such host') !== false) {
                $this->warn("⚠️  {$desc} - ไม่พบ host: {$host}");
            } elseif (strpos($errorMsg, 'Access denied') !== false) {
                $this->warn("⚠️  {$desc} - เข้าถึงไม่ได้ (username/password ไม่ถูกต้อง)");
            } elseif (strpos($errorMsg, 'Unknown database') !== false) {
                $this->warn("⚠️  {$desc} - ไม่พบฐานข้อมูล");
            } else {
                $this->warn("⚠️  {$desc} - " . substr($errorMsg, 0, 80) . (strlen($errorMsg) > 80 ? '...' : ''));
            }
            
            return false;
        }
    }
}