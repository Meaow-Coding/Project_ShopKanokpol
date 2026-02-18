<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use App\Models\FrmObjectConditionalAttribute;

class UpdateConditionalAttributeNames extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'frm:update-conditional-names {--dry-run}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'ตั้งชื่อและอัพเดท description ให้กับ conditional attributes ตามหน้าที่';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $dryRun = $this->option('dry-run');

        $this->info('🔍 กำลังวิเคราะห์และตั้งชื่อ conditional attributes...');
        $this->newLine();

        // ดึงข้อมูลทั้งหมด
        $conditions = FrmObjectConditionalAttribute::all();
        $total = $conditions->count();
        $updated = 0;

        $this->info("📊 พบ conditional attributes ทั้งหมด: {$total} รายการ");
        $this->newLine();

        $bar = $this->output->createProgressBar($total);
        $bar->start();

        foreach ($conditions as $condition) {
            $name = $this->generateName($condition);
            $type = $this->generateType($condition);
            $description = $this->generateDescription($condition);

            // ตรวจสอบว่ามีการเปลี่ยนแปลงหรือไม่
            if ($condition->condition_type !== $type || $condition->description !== $description) {
                if (!$dryRun) {
                    $condition->condition_type = $type;
                    $condition->description = $description;
                    $condition->save();
                }
                $updated++;
            }

            $bar->advance();
        }

        $bar->finish();
        $this->newLine(2);

        if ($dryRun) {
            $this->info("✅ [DRY RUN] จะอัพเดท: {$updated} รายการ");
        } else {
            $this->info("✅ อัพเดทแล้ว: {$updated} รายการ");
        }

        $this->newLine();
        $this->info("📊 สรุปประเภท Conditional Attributes:");
        $this->newLine();

        // แสดงสรุปตามประเภท
        $summary = FrmObjectConditionalAttribute::select(
            'condition_type',
            DB::raw('count(*) as count')
        )
        ->groupBy('condition_type')
        ->orderBy('condition_type')
        ->get();

        foreach ($summary as $item) {
            $this->line("  {$item->condition_type}: {$item->count} รายการ");
        }

        return Command::SUCCESS;
    }

    /**
     * สร้างชื่อสำหรับ conditional attribute
     */
    private function generateName($condition)
    {
        // ใช้ description เป็นชื่อ
        return $this->generateDescription($condition);
    }

    /**
     * สร้างประเภทสำหรับ conditional attribute
     */
    private function generateType($condition)
    {
        $attrName = $condition->attribute_name;
        $attrValue = $condition->attribute_value ?? '';
        $expression = $condition->condition_expression ?? '';

        // font.strikethrough - ขีดฆ่า
        if ($attrName === 'font.strikethrough') {
            if (strpos($expression, 'trandetailitem_fprocess = -1') !== false) {
                return 'strikethrough_when_cancelled';
            }
            return 'strikethrough_conditional';
        }

        // visible - การแสดงผล
        if ($attrName === 'visible') {
            // แสดงเมื่อเอกสารถูกยกเลิก (VOID)
            if (strpos($expression, 'trans_fcancel') !== false || strpos($attrValue, 'trans_fcancel') !== false) {
                return 'visible_when_cancelled';
            }
            
            // แสดงเฉพาะหน้าสุดท้าย
            if (strpos($expression, 'pagecount') !== false || strpos($attrValue, 'pagecount') !== false) {
                return 'visible_last_page_only';
            }
            
            // ซ่อนเมื่อไม่มีรายการสินค้า
            if (strpos($expression, 'trandetailitem_sysitemid') !== false || strpos($attrValue, 'trandetailitem_sysitemid') !== false) {
                if (strpos($expression, 'isnull') !== false || strpos($attrValue, 'isnull') !== false) {
                    return 'visible_when_has_item';
                }
                return 'visible_item_based';
            }
            
            // ซ่อนเมื่อ scancode = 'newline'
            if (strpos($expression, 'scancode') !== false || strpos($attrValue, 'scancode') !== false) {
                if (strpos($expression, 'newline') !== false || strpos($attrValue, 'newline') !== false) {
                    return 'visible_hide_newline';
                }
                return 'visible_scan_based';
            }
            
            // ซ่อนเมื่อ pricequantityui ใน (8,9) หรือ price = 0
            if (strpos($expression, 'pricequantityui') !== false || strpos($attrValue, 'pricequantityui') !== false) {
                return 'visible_price_based';
            }
            
            // ซ่อนตาม itemmanagement
            if (strpos($expression, 'itemmanagement') !== false || strpos($attrValue, 'itemmanagement') !== false) {
                return 'visible_management_based';
            }
            
            // ซ่อนเมื่อ compute_23 = 0
            if (strpos($expression, 'compute_23') !== false || strpos($attrValue, 'compute_23') !== false) {
                return 'visible_compute_based';
            }
            
            // ซ่อนเมื่อไม่มี cf_tt_tranno
            if (strpos($expression, 'cf_tt_tranno') !== false || strpos($attrValue, 'cf_tt_tranno') !== false) {
                return 'visible_transno_based';
            }
            
            // ซ่อนเมื่อ itemname ว่าง
            if (strpos($expression, 'trandetailitem_itemname') !== false || strpos($attrValue, 'trandetailitem_itemname') !== false) {
                return 'visible_itemname_based';
            }
            
            // ~t0 = ซ่อนตลอด
            if (strpos($attrValue, '~t0') !== false || $attrValue === '1~t0') {
                return 'visible_always_hide';
            }
            
            return 'visible_conditional';
        }

        // y2 - ความสูงบรรทัด
        if ($attrName === 'y2') {
            if (strpos($expression, 'rowheight') !== false || strpos($attrValue, 'rowheight') !== false) {
                return 'height_auto_row';
            }
            return 'height_conditional';
        }

        // expression - การแสดงผลแบบมีเงื่อนไข
        if ($attrName === 'expression') {
            // เช็ค trandate
            if (strpos($attrValue, 'cf_tt_tranno') !== false || strpos($expression, 'cf_tt_tranno') !== false) {
                return 'expression_transno_based';
            }
            
            // เช็คที่อยู่
            if (strpos($attrValue, 'address') !== false || strpos($expression, 'address') !== false) {
                return 'expression_address_based';
            }
            
            // เช็ค branch info
            if (strpos($attrValue, 'branch_') !== false || strpos($expression, 'branch_') !== false) {
                return 'expression_branch_based';
            }
            
            return 'expression_conditional';
        }

        return 'other_conditional';
    }

    /**
     * สร้าง description สำหรับ conditional attribute
     */
    private function generateDescription($condition)
    {
        $attrName = $condition->attribute_name;
        $attrValue = $condition->attribute_value ?? '';
        $expression = $condition->condition_expression ?? '';
        $bandName = $condition->band_name;

        // font.strikethrough - ขีดฆ่า
        if ($attrName === 'font.strikethrough') {
            if (strpos($expression, 'trandetailitem_fprocess = -1') !== false) {
                return 'ขีดฆ่าข้อความเมื่อรายการถูกยกเลิก (process = -1)';
            }
            return 'ขีดฆ่าข้อความแบบมีเงื่อนไข';
        }

        // visible - การแสดงผล
        if ($attrName === 'visible') {
            // แสดงเมื่อเอกสารถูกยกเลิก (VOID)
            if (strpos($expression, 'trans_fcancel') !== false || strpos($attrValue, 'trans_fcancel') !== false) {
                return 'แสดงเมื่อเอกสารถูกยกเลิก (VOID)';
            }
            
            // แสดงเฉพาะหน้าสุดท้าย
            if (strpos($expression, 'pagecount') !== false || strpos($attrValue, 'pagecount') !== false) {
                return 'แสดงเฉพาะหน้าสุดท้ายของเอกสาร';
            }
            
            // ซ่อนเมื่อไม่มีรายการสินค้า
            if (strpos($expression, 'trandetailitem_sysitemid') !== false || strpos($attrValue, 'trandetailitem_sysitemid') !== false) {
                if (strpos($expression, 'isnull') !== false || strpos($attrValue, 'isnull') !== false) {
                    if (strpos($expression, 'scancode') !== false && strpos($expression, 'newline') !== false) {
                        return 'ซ่อนเมื่อไม่มีรายการสินค้าหรือเป็นบรรทัดว่าง (newline)';
                    }
                    if (strpos($expression, 'itemmanagement') !== false) {
                        return 'ซ่อนเมื่อไม่มีรายการสินค้าหรือเป็นสินค้าบริการ (itemmanagement > 30 หรือ = 21)';
                    }
                    return 'ซ่อนเมื่อไม่มีรายการสินค้า (sysitemid is null)';
                }
                if (strpos($expression, 'pricequantityui') !== false) {
                    return 'ซ่อนเมื่อ pricequantityui ใน (8,9) หรือราคา = 0';
                }
                return 'แสดง/ซ่อนตามรายการสินค้า';
            }
            
            // ซ่อนเมื่อ scancode = 'newline'
            if (strpos($expression, 'scancode') !== false || strpos($attrValue, 'scancode') !== false) {
                if (strpos($expression, 'newline') !== false || strpos($attrValue, 'newline') !== false) {
                    return 'ซ่อนเมื่อ scancode = "newline" (บรรทัดว่าง)';
                }
                return 'แสดง/ซ่อนตาม scancode';
            }
            
            // ซ่อนเมื่อ pricequantityui ใน (8,9) หรือ price = 0
            if (strpos($expression, 'pricequantityui') !== false || strpos($attrValue, 'pricequantityui') !== false) {
                return 'ซ่อนเมื่อ pricequantityui ใน (8,9) หรือราคา = 0';
            }
            
            // ซ่อนตาม itemmanagement
            if (strpos($expression, 'itemmanagement') !== false || strpos($attrValue, 'itemmanagement') !== false) {
                return 'ซ่อนเมื่อ itemmanagement > 30 หรือ = 21 (สินค้าบริการ)';
            }
            
            // ซ่อนเมื่อ compute_23 = 0
            if (strpos($expression, 'compute_23') !== false || strpos($attrValue, 'compute_23') !== false) {
                return 'ซ่อนเมื่อ compute_23 = 0';
            }
            
            // ซ่อนเมื่อไม่มี cf_tt_tranno
            if (strpos($expression, 'cf_tt_tranno') !== false || strpos($attrValue, 'cf_tt_tranno') !== false) {
                return 'ซ่อนเมื่อไม่มีเลขที่อ้างอิง (cf_tt_tranno is null)';
            }
            
            // ซ่อนเมื่อ itemname ว่าง
            if (strpos($expression, 'trandetailitem_itemname') !== false || strpos($attrValue, 'trandetailitem_itemname') !== false) {
                return 'ซ่อนเมื่อชื่อสินค้าว่าง';
            }
            
            // ~t0 = ซ่อนตลอด
            if (strpos($attrValue, '~t0') !== false || $attrValue === '1~t0') {
                return 'ซ่อนตลอดเวลา (~t0)';
            }
            
            return 'แสดง/ซ่อนแบบมีเงื่อนไข';
        }

        // y2 - ความสูงบรรทัด
        if ($attrName === 'y2') {
            if (strpos($expression, 'rowheight') !== false || strpos($attrValue, 'rowheight') !== false) {
                return 'ปรับความสูงบรรทัดอัตโนมัติตาม rowheight()';
            }
            return 'ปรับความสูงแบบมีเงื่อนไข';
        }

        // expression - การแสดงผลแบบมีเงื่อนไข
        if ($attrName === 'expression') {
            // เช็ค trandate
            if (strpos($attrValue, 'cf_tt_tranno') !== false || strpos($expression, 'cf_tt_tranno') !== false) {
                return 'แสดงเลขที่อ้างอิงเมื่อมีค่า (cf_tt_tranno)';
            }
            
            // เช็คที่อยู่
            if (strpos($attrValue, 'address') !== false || strpos($expression, 'address') !== false) {
                return 'แสดงที่อยู่แบบมีเงื่อนไข (address)';
            }
            
            // เช็ค branch info
            if (strpos($attrValue, 'branch_') !== false || strpos($expression, 'branch_') !== false) {
                return 'แสดงข้อมูลสาขาแบบมีเงื่อนไข (branch)';
            }
            
            return 'แสดงผลแบบมีเงื่อนไข (expression)';
        }

        return 'เงื่อนไขอื่นๆ';
    }
}