<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // คงเหลือไว้เพื่อความเข้ากันได้ย้อนหลัง แต่ไม่มีการเพิ่มคอลัมน์อีกต่อไป
        if (!Schema::hasTable('product')) {
            return;
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('product')) {
            Schema::table('product', function (Blueprint $table) {
                if (Schema::hasColumn('product', 'unit_large')) {
                    $table->dropColumn('unit_large');
                }
                if (Schema::hasColumn('product', 'unit_ratio')) {
                    $table->dropColumn('unit_ratio');
                }
            });
        }
    }
};
