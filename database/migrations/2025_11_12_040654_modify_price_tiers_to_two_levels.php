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
            if (Schema::hasColumn('product', 'price_tier_2')) {
                $table->dropColumn('price_tier_2');
            }
            if (Schema::hasColumn('product', 'price_tier_3')) {
                $table->dropColumn('price_tier_3');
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
            $table->decimal('price_tier_2', 10, 2)->default(0)->after('price')->comment('ราคาระดับ 2 (ย้อนกลับ)');
            $table->decimal('price_tier_3', 10, 2)->default(0)->after('price_tier_2')->comment('ราคาระดับ 3 (ย้อนกลับ)');
        });
    }
};
