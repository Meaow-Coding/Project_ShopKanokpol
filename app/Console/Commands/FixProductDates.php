<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class FixProductDates extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'fix:product-dates';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'แก้ไขคอลัมน์วันที่ในตาราง product ให้มีค่าทุกชิ้น';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('กำลังตรวจสอบโครงสร้างคอลัมน์วันที่...');

        // ตรวจสอบโครงสร้างคอลัมน์
        $columns = DB::select("SHOW COLUMNS FROM `product` WHERE Field IN ('created_at', 'updated_at', 'deleted_at')");
        
        foreach ($columns as $column) {
            $this->line("{$column->Field}: {$column->Type} ({$column->Null})");
        }

        $this->info('กำลังลบข้อมูลที่ไม่ถูกต้องออกก่อน...');

        // ลบข้อมูลที่ไม่ถูกต้องออกก่อน (ตั้งเป็น NULL)
        try {
            DB::statement("UPDATE `product` SET `created_at` = NULL WHERE `created_at` = 'created_at' OR `created_at` = 'updated_at' OR `created_at` = 'deleted_at' OR `created_at` = ''");
            $this->info("ลบข้อมูล created_at ที่ไม่ถูกต้องสำเร็จ");
        } catch (\Exception $e) {
            $this->warn("ไม่สามารถลบข้อมูล created_at: " . $e->getMessage());
        }

        try {
            DB::statement("UPDATE `product` SET `updated_at` = NULL WHERE `updated_at` = 'created_at' OR `updated_at` = 'updated_at' OR `updated_at` = 'deleted_at' OR `updated_at` = ''");
            $this->info("ลบข้อมูล updated_at ที่ไม่ถูกต้องสำเร็จ");
        } catch (\Exception $e) {
            $this->warn("ไม่สามารถลบข้อมูล updated_at: " . $e->getMessage());
        }

        try {
            DB::statement("UPDATE `product` SET `deleted_at` = NULL WHERE `deleted_at` = 'created_at' OR `deleted_at` = 'updated_at' OR `deleted_at` = 'deleted_at' OR `deleted_at` = ''");
            $this->info("ลบข้อมูล deleted_at ที่ไม่ถูกต้องสำเร็จ");
        } catch (\Exception $e) {
            $this->warn("ไม่สามารถลบข้อมูล deleted_at: " . $e->getMessage());
        }

        $this->info('กำลังแก้ไขโครงสร้างคอลัมน์วันที่...');

        // เปลี่ยนประเภทคอลัมน์เป็น TIMESTAMP
        try {
            DB::statement("ALTER TABLE `product` MODIFY COLUMN `created_at` TIMESTAMP NULL DEFAULT NULL");
            $this->info("แก้ไขโครงสร้าง created_at สำเร็จ");
        } catch (\Exception $e) {
            $this->warn("ไม่สามารถแก้ไขโครงสร้าง created_at: " . $e->getMessage());
        }

        try {
            DB::statement("ALTER TABLE `product` MODIFY COLUMN `updated_at` TIMESTAMP NULL DEFAULT NULL");
            $this->info("แก้ไขโครงสร้าง updated_at สำเร็จ");
        } catch (\Exception $e) {
            $this->warn("ไม่สามารถแก้ไขโครงสร้าง updated_at: " . $e->getMessage());
        }

        try {
            DB::statement("ALTER TABLE `product` MODIFY COLUMN `deleted_at` TIMESTAMP NULL DEFAULT NULL");
            $this->info("แก้ไขโครงสร้าง deleted_at สำเร็จ");
        } catch (\Exception $e) {
            $this->warn("ไม่สามารถแก้ไขโครงสร้าง deleted_at: " . $e->getMessage());
        }

        $this->info('กำลังแก้ไขข้อมูลวันที่...');

        // แก้ไข created_at และ updated_at ให้มีค่า
        try {
            DB::statement("UPDATE `product` SET `created_at` = NOW() WHERE `created_at` IS NULL");
            $this->info("แก้ไข created_at สำเร็จ");
        } catch (\Exception $e) {
            $this->warn("ไม่สามารถแก้ไข created_at: " . $e->getMessage());
        }

        try {
            DB::statement("UPDATE `product` SET `updated_at` = NOW() WHERE `updated_at` IS NULL");
            $this->info("แก้ไข updated_at สำเร็จ");
        } catch (\Exception $e) {
            $this->warn("ไม่สามารถแก้ไข updated_at: " . $e->getMessage());
        }

        // แสดงสรุป
        $total = DB::table('product')->count();
        $this->info("เสร็จสิ้น! ตาราง product มีทั้งหมด {$total} แถว");
        
        return Command::SUCCESS;
    }
}
