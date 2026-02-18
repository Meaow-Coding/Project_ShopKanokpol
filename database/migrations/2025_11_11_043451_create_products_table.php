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
        Schema::create('product', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique()->comment('รหัสสินค้า');
            $table->string('name')->comment('ชื่อสินค้า');
            $table->decimal('price', 10, 2)->default(0)->comment('ราคา');
            $table->integer('stock')->default(0)->comment('จำนวนคงคลัง');
            $table->string('unit')->default('ชิ้น')->comment('หน่วย');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('product');
    }
};
