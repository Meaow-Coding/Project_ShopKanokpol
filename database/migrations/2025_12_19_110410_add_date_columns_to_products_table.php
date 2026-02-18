<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('product', function (Blueprint $table) {
            $table->date('created_date')->nullable()->after('created_at')->comment('วันที่สร้าง');
            $table->date('updated_date')->nullable()->after('updated_at')->comment('วันที่แก้ไข');
        });

        // อัปเดตข้อมูลที่มีอยู่ให้มีวันที่เป็นวันนี้
        DB::table('product')->whereNull('created_date')->update([
            'created_date' => now()->toDateString(),
            'updated_date' => now()->toDateString(),
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('product', function (Blueprint $table) {
            $table->dropColumn(['created_date', 'updated_date']);
        });
    }
};
