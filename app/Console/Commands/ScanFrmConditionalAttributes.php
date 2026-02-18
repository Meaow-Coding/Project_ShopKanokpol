<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use App\Models\FrmObjectConditionalAttribute;
use App\Http\Controllers\FrmEditorController;

class ScanFrmConditionalAttributes extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'frm:scan-conditional-attributes {--path=} {--dry-run} {--host=} {--port=}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'สแกน conditional attributes จากไฟล์ .frm ที่ชื่อเป็นภาษาไทย';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $path = $this->option('path') ?: 'C:\SeniorSoft ProMaxx\Form';
        $dryRun = $this->option('dry-run');
        $dbHost = $this->option('host');

        $this->info("🔍 เริ่มสแกนไฟล์ .frm จาก: {$path}");

        // Override DB_HOST ถ้าระบุมา
        if ($dbHost) {
            $currentHost = config('database.connections.mysql.host');
            $this->info("ตั้งค่า DB_HOST จาก '{$currentHost}' เป็น '{$dbHost}'...");
            config(['database.connections.mysql.host' => $dbHost]);
            \DB::purge('mysql');
        }

        // ตรวจสอบการเชื่อมต่อฐานข้อมูล (ถ้าไม่ใช่ dry-run)
        $dbAvailable = true;
        if (!$dryRun) {
            try {
                \DB::connection()->getPdo();
                $this->info("✅ เชื่อมต่อฐานข้อมูลสำเร็จ (Host: " . config('database.connections.mysql.host') . ")");
            } catch (\Exception $e) {
                $dbAvailable = false;
                $this->warn("⚠️  ไม่สามารถเชื่อมต่อฐานข้อมูลได้: " . $e->getMessage());
                $this->warn("   จะสแกนไฟล์เท่านั้น (ไม่บันทึกลงฐานข้อมูล)");
                $this->warn("\n💡 ถ้าใช้ Docker ให้รัน:");
                $this->line("   docker-compose exec web php artisan frm:scan-conditional-attributes");
                $this->warn("\n💡 ถ้ารันนอก Docker ให้ระบุ host และ port:");
                $this->line("   php artisan frm:scan-conditional-attributes --host=127.0.0.1 --port=33306");
            }
        }

        // ตรวจสอบว่า path มีอยู่จริง
        if (!is_dir($path)) {
            $this->error("❌ ไม่พบโฟลเดอร์: {$path}");
            return Command::FAILURE;
        }

        // หาไฟล์ .frm ทั้งหมด (รองรับทั้ง .frm และ .FRM)
        $files = array_merge(
            glob($path . DIRECTORY_SEPARATOR . '*.frm'),
            glob($path . DIRECTORY_SEPARATOR . '*.FRM')
        );
        
        // ลบ duplicate (ถ้ามี)
        $files = array_unique($files);
        
        if (empty($files)) {
            $this->warn("⚠️  ไม่พบไฟล์ .frm ในโฟลเดอร์");
            return Command::FAILURE;
        }

        $this->info("📁 พบไฟล์ .frm ทั้งหมด: " . count($files) . " ไฟล์");

        // กรองเฉพาะไฟล์ที่มีชื่อเป็นภาษาไทย
        $thaiFiles = [];
        foreach ($files as $file) {
            $fileName = basename($file);
            if ($this->containsThai($fileName)) {
                $thaiFiles[] = $file;
            }
        }

        $this->info("🇹🇭 พบไฟล์ที่มีชื่อเป็นภาษาไทย: " . count($thaiFiles) . " ไฟล์");

        if (empty($thaiFiles)) {
            $this->warn("⚠️  ไม่พบไฟล์ที่มีชื่อเป็นภาษาไทย");
            return Command::FAILURE;
        }

        // สร้าง instance ของ FrmEditorController เพื่อใช้ methods
        $controller = app(FrmEditorController::class);
        $reflection = new \ReflectionClass($controller);
        
        $totalScanned = 0;
        $totalSaved = 0;
        $errors = [];

        // สแกนแต่ละไฟล์
        foreach ($thaiFiles as $filePath) {
            $fileName = basename($filePath, '.frm'); // ลบ extension
            $fileName = basename($fileName, '.FRM'); // ลบ extension (case insensitive)
            $this->line("📄 กำลังสแกน: " . basename($filePath));

            try {
                // อ่านไฟล์
                $content = file_get_contents($filePath);
                if ($content === false) {
                    $this->warn("  ⚠️  ไม่สามารถอ่านไฟล์: {$fileName}");
                    continue;
                }

                // Parse ไฟล์ (ใช้ reflection เพื่อเรียก private method)
                $parseMethod = $reflection->getMethod('parseFrmFile');
                $parseMethod->setAccessible(true);
                $frmData = $parseMethod->invoke($controller, $content);

                if (!$frmData || !isset($frmData['bands'])) {
                    $this->warn("  ⚠️  ไม่สามารถ parse ไฟล์: {$fileName}");
                    continue;
                }

                // สแกน conditional attributes (ใช้ reflection เพื่อเรียก private method)
                $scanMethod = $reflection->getMethod('scanConditionalAttributes');
                $scanMethod->setAccessible(true);
                $scannedConditions = $scanMethod->invoke($controller, $frmData, basename($filePath));

                if (empty($scannedConditions)) {
                    $this->line("  ℹ️  ไม่พบ conditional attributes ในไฟล์นี้");
                    continue;
                }

                $this->info("  ✅ พบ conditional attributes: " . count($scannedConditions) . " รายการ");

                // บันทึกลงฐานข้อมูล (ถ้าไม่ใช่ dry-run และฐานข้อมูลพร้อม)
                if (!$dryRun && $dbAvailable) {
                    try {
                        $saved = $this->batchSaveConditions($scannedConditions);
                        $this->info("  💾 บันทึกแล้ว: {$saved} รายการ");
                        $totalSaved += $saved;
                    } catch (\Exception $e) {
                        $this->error("  ❌ ไม่สามารถบันทึกลงฐานข้อมูลได้: " . $e->getMessage());
                        $errors[] = [
                            'file' => basename($filePath),
                            'error' => 'Database error: ' . $e->getMessage()
                        ];
                        // ยังคงนับจำนวนที่สแกนได้ แต่ไม่บันทึกลงฐานข้อมูล
                    }
                } else if ($dryRun) {
                    $this->line("  [DRY RUN] จะบันทึก: " . count($scannedConditions) . " รายการ");
                } else {
                    $this->line("  ⚠️  ข้ามการบันทึก (ฐานข้อมูลไม่พร้อม)");
                }

                // นับจำนวนที่สแกนได้เสมอ
                $totalScanned += count($scannedConditions);

            } catch (\Exception $e) {
                $this->error("  ❌ เกิดข้อผิดพลาด: " . $e->getMessage());
                $errors[] = [
                    'file' => $fileName,
                    'error' => $e->getMessage()
                ];
                Log::error('Scan FRM Error', [
                    'file' => $fileName,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
            }
        }

        // สรุปผล
        $this->newLine();
        $this->info("=" . str_repeat("=", 60));
        $this->info("📊 สรุปผลการสแกน");
        $this->info("=" . str_repeat("=", 60));
        $this->info("ไฟล์ที่สแกน: " . count($thaiFiles) . " ไฟล์");
        $this->info("Conditional attributes ที่พบ: {$totalScanned} รายการ");
        
        if (!$dryRun) {
            $this->info("บันทึกลงฐานข้อมูล: {$totalSaved} รายการ");
        } else {
            $this->info("[DRY RUN] จะบันทึก: {$totalScanned} รายการ");
        }

        if (!empty($errors)) {
            $this->newLine();
            $this->warn("⚠️  เกิดข้อผิดพลาด: " . count($errors) . " รายการ");
            // แสดงแค่ 10 errors แรกเพื่อไม่ให้ output ยาวเกินไป
            $displayErrors = array_slice($errors, 0, 10);
            foreach ($displayErrors as $error) {
                $this->error("  - {$error['file']}: " . (strlen($error['error']) > 100 ? substr($error['error'], 0, 100) . '...' : $error['error']));
            }
            if (count($errors) > 10) {
                $this->warn("  ... และอีก " . (count($errors) - 10) . " รายการ (ตรวจสอบ log สำหรับรายละเอียด)");
            }
        }

        $this->newLine();
        if ($totalScanned > 0) {
            $this->info("✅ การสแกนเสร็จสมบูรณ์!");
        } else {
            $this->warn("⚠️  ไม่พบ conditional attributes จากไฟล์ที่สแกน");
        }

        return Command::SUCCESS;
    }

    /**
     * ตรวจสอบว่าสตริงมีอักษรไทยหรือไม่
     */
    private function containsThai($string)
    {
        // ตรวจสอบว่ามีอักษรไทย (Unicode range: 0x0E00-0x0E7F) หรือไม่
        return preg_match('/[\x{0E00}-\x{0E7F}]/u', $string);
    }

    /**
     * บันทึก conditions แบบ batch เพื่อประสิทธิภาพที่ดีกว่า
     */
    private function batchSaveConditions($conditions)
    {
        if (empty($conditions)) {
            return 0;
        }

        $saved = 0;
        $batchSize = 100; // บันทึกทีละ 100 รายการ

        // แบ่งเป็น batches
        $batches = array_chunk($conditions, $batchSize);

        foreach ($batches as $batch) {
            try {
                \DB::beginTransaction();
                
                foreach ($batch as $condition) {
                    try {
                        FrmObjectConditionalAttribute::updateOrCreate(
                            [
                                'frm_file_name' => $condition['frm_file_name'],
                                'object_name' => $condition['object_name'],
                                'attribute_name' => $condition['attribute_name'],
                                'band_name' => $condition['band_name'],
                            ],
                            $condition
                        );
                        $saved++;
                    } catch (\Exception $e) {
                        // Log แต่ยังดำเนินการต่อ
                        Log::warning('Failed to save condition', [
                            'condition' => $condition,
                            'error' => $e->getMessage()
                        ]);
                    }
                }

                \DB::commit();
            } catch (\Exception $e) {
                \DB::rollBack();
                throw $e; // throw เพื่อให้ caller จัดการ
            }
        }

        return $saved;
    }
}
