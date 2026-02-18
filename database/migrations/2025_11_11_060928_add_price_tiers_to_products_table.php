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
        // Migration เดิมถูกยกเลิก ไม่มีการเพิ่มคอลัมน์อีกต่อไป
        if (!Schema::hasTable('product')) {
            return;
        }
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
            if (Schema::hasColumn('product', 'price_tier_0')) {
                $table->dropColumn('price_tier_0');
            }
            if (Schema::hasColumn('product', 'price_tier_1')) {
                $table->dropColumn('price_tier_1');
            }
            if (Schema::hasColumn('product', 'price_tier_2')) {
                $table->dropColumn('price_tier_2');
            }
            if (Schema::hasColumn('product', 'price_tier_3')) {
                $table->dropColumn('price_tier_3');
            }
        });
    }
};
