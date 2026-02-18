<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use App\Models\FrmObjectConditionalAttribute;

class CleanDuplicateConditionalAttributes extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'frm:clean-duplicates {--dry-run} {--host=}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'ตรวจสอบและลบ conditional attributes ที่ซ้ำกัน';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $dryRun = $this->option('dry-run');
        $dbHost = $this->option('host');

        $this->info("🔍 เริ่มตรวจสอบข้อมูลซ้ำกัน...");

        // Override DB_HOST ถ้าระบุมา
        if ($dbHost) {
            $currentHost = config('database.connections.mysql.host');
            $this->info("ตั้งค่า DB_HOST จาก '{$currentHost}' เป็น '{$dbHost}'...");
            config(['database.connections.mysql.host' => $dbHost]);
            DB::purge('mysql');
        }

        // ตรวจสอบการเชื่อมต่อฐานข้อมูล
        try {
            DB::connection()->getPdo();
            $this->info("✅ เชื่อมต่อฐานข้อมูลสำเร็จ (Host: " . config('database.connections.mysql.host') . ")");
        } catch (\Exception $e) {
            $this->error("❌ ไม่สามารถเชื่อมต่อฐานข้อมูลได้: " . $e->getMessage());
            $this->warn("\n💡 ถ้าใช้ Docker ให้รัน:");
            $this->line("   docker-compose exec web php artisan frm:clean-duplicates");
            $this->warn("\n💡 ถ้ารันนอก Docker ให้ระบุ host:");
            $this->line("   php artisan frm:clean-duplicates --host=127.0.0.1");
            $this->line("   หรือ php artisan frm:clean-duplicates --host=localhost");
            return Command::FAILURE;
        }

        // ตรวจสอบว่าตารางมีอยู่หรือไม่
        if (!DB::getSchemaBuilder()->hasTable('frm_object_conditional_attributes')) {
            $this->error("❌ ไม่พบตาราง frm_object_conditional_attributes");
            $this->info("💡 รัน migration: php artisan migrate");
            return Command::FAILURE;
        }

        // ค้นหาข้อมูลซ้ำกัน (ตาม unique key: frm_file_name, object_name, attribute_name, band_name)
        $this->info("📊 กำลังค้นหาข้อมูลซ้ำกัน...");

        $duplicates = DB::table('frm_object_conditional_attributes')
            ->select('frm_file_name', 'object_name', 'attribute_name', 'band_name', DB::raw('COUNT(*) as count'))
            ->groupBy('frm_file_name', 'object_name', 'attribute_name', 'band_name')
            ->havingRaw('COUNT(*) > 1')
            ->get();

        if ($duplicates->isEmpty()) {
            $this->info("✅ ไม่พบข้อมูลซ้ำกัน");
            return Command::SUCCESS;
        }

        $this->warn("⚠️  พบข้อมูลซ้ำกัน: " . $duplicates->count() . " ชุด");

        // แสดงตัวอย่างข้อมูลซ้ำ
        $this->newLine();
        $this->info("📋 ตัวอย่างข้อมูลซ้ำ (แสดง 10 ชุดแรก):");
        $displayCount = min(10, $duplicates->count());
        foreach ($duplicates->take($displayCount) as $dup) {
            $this->line("  - {$dup->frm_file_name} / {$dup->object_name} / {$dup->attribute_name} / {$dup->band_name} ({$dup->count} รายการ)");
        }
        if ($duplicates->count() > 10) {
            $this->line("  ... และอีก " . ($duplicates->count() - 10) . " ชุด");
        }

        // นับจำนวนรายการที่ต้องลบ
        $totalDuplicates = 0;
        $totalToKeep = 0;
        $totalToDelete = 0;

        foreach ($duplicates as $dup) {
            $totalDuplicates += $dup->count;
            $totalToKeep += 1; // คงไว้ 1 รายการ
            $totalToDelete += ($dup->count - 1); // ลบส่วนที่ซ้ำ
        }

        $this->newLine();
        $this->info("📊 สรุป:");
        $this->info("  - จำนวนชุดที่ซ้ำ: " . $duplicates->count() . " ชุด");
        $this->info("  - จำนวนรายการทั้งหมด: {$totalDuplicates} รายการ");
        $this->info("  - จะคงไว้: {$totalToKeep} รายการ");
        $this->info("  - จะลบ: {$totalToDelete} รายการ");

        if ($dryRun) {
            $this->newLine();
            $this->warn("[DRY RUN] จะลบ {$totalToDelete} รายการ");
            return Command::SUCCESS;
        }

        // ยืนยันการลบ
        if (!$this->confirm('ต้องการลบข้อมูลซ้ำกัน ' . $totalToDelete . ' รายการ?', true)) {
            $this->info("❌ ยกเลิกการลบข้อมูล");
            return Command::FAILURE;
        }

        // ลบข้อมูลซ้ำ (คงไว้แค่รายการแรกของแต่ละชุด)
        $this->newLine();
        $this->info("🗑️  กำลังลบข้อมูลซ้ำกัน...");

        $deletedCount = 0;
        $keptCount = 0;
        $errors = [];

        try {
            DB::beginTransaction();

            foreach ($duplicates as $dup) {
                // หาข้อมูลทั้งหมดที่ซ้ำกัน (เรียงตาม created_at ล่าสุดก่อน)
                $records = FrmObjectConditionalAttribute::where('frm_file_name', $dup->frm_file_name)
                    ->where('object_name', $dup->object_name)
                    ->where('attribute_name', $dup->attribute_name)
                    ->where('band_name', $dup->band_name)
                    ->orderBy('created_at', 'desc')
                    ->orderBy('id', 'desc')
                    ->get();

                if ($records->count() > 1) {
                    // คงไว้แค่รายการแรก (ล่าสุด)
                    $keepRecord = $records->first();
                    $keptCount++;

                    // ลบรายการที่เหลือ
                    $toDelete = $records->slice(1);
                    foreach ($toDelete as $record) {
                        try {
                            $record->delete();
                            $deletedCount++;
                        } catch (\Exception $e) {
                            $errors[] = [
                                'id' => $record->id,
                                'error' => $e->getMessage()
                            ];
                            Log::error('Failed to delete duplicate record', [
                                'id' => $record->id,
                                'error' => $e->getMessage()
                            ]);
                        }
                    }
                }
            }

            DB::commit();

            $this->newLine();
            $this->info("✅ ลบข้อมูลซ้ำกันเสร็จสิ้น");
            $this->info("  - คงไว้: {$keptCount} รายการ");
            $this->info("  - ลบแล้ว: {$deletedCount} รายการ");

            if (!empty($errors)) {
                $this->warn("⚠️  เกิดข้อผิดพลาด: " . count($errors) . " รายการ");
                foreach (array_slice($errors, 0, 10) as $error) {
                    $this->error("  - ID {$error['id']}: {$error['error']}");
                }
            }

            // ตรวจสอบอีกครั้งว่ายังมีซ้ำหรือไม่
            $remainingDuplicates = DB::table('frm_object_conditional_attributes')
                ->select('frm_file_name', 'object_name', 'attribute_name', 'band_name', DB::raw('COUNT(*) as count'))
                ->groupBy('frm_file_name', 'object_name', 'attribute_name', 'band_name')
                ->havingRaw('COUNT(*) > 1')
                ->count();

            if ($remainingDuplicates > 0) {
                $this->warn("⚠️  ยังมีข้อมูลซ้ำกันเหลืออยู่: {$remainingDuplicates} ชุด");
            } else {
                $this->info("✅ ไม่มีข้อมูลซ้ำกันเหลืออยู่");
            }

            return Command::SUCCESS;

        } catch (\Exception $e) {
            DB::rollBack();
            $this->error("❌ เกิดข้อผิดพลาด: " . $e->getMessage());
            Log::error('Clean Duplicates Error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return Command::FAILURE;
        }
    }
}
