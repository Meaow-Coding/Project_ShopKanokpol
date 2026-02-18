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
            if (Schema::hasColumn('product', 'price_tier_0')) {
                $table->dropColumn('price_tier_0');
            }
            if (Schema::hasColumn('product', 'price_tier_1')) {
                $table->dropColumn('price_tier_1');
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
            $table->decimal('price_tier_0', 10, 2)->default(0)->after('price')->comment('ราคาระดับ 0 (ย้อนกลับ)');
            $table->decimal('price_tier_1', 10, 2)->default(0)->after('price_tier_0')->comment('ราคาระดับ 1 (ย้อนกลับ)');
        });
    }
};
