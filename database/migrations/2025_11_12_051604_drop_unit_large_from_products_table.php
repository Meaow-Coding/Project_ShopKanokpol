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
        if (!Schema::hasTable('product')) {
            return;
        }

        Schema::table('product', function (Blueprint $table) {
            if (Schema::hasColumn('product', 'unit_large')) {
                $table->dropColumn('unit_large');
            }
            if (Schema::hasColumn('product', 'unit_ratio')) {
                $table->dropColumn('unit_ratio');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (!Schema::hasTable('product')) {
            return;
        }

        Schema::table('product', function (Blueprint $table) {
            $table->string('unit_large')->nullable()->after('unit')->comment('หน่วยใหญ่ (ย้อนกลับ)');
            $table->integer('unit_ratio')->default(1)->after('unit_large')->comment('อัตราส่วนหน่วยใหญ่ต่อหน่วยย่อย (ย้อนกลับ)');
        });
    }
};
