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
        Schema::create('frm_object_conditional_attributes', function (Blueprint $table) {
            $table->id();
            $table->string('frm_file_name', 255)->comment('ชื่อไฟล์ FRM');
            $table->string('object_name', 255)->comment('ชื่อ object');
            $table->enum('object_type', ['text', 'compute', 'line', 'rectangle'])->comment('ประเภท object');
            $table->enum('band_name', ['header', 'detail', 'footer', 'foreground'])->comment('ชื่อ band');
            $table->string('attribute_name', 100)->comment('ชื่อ attribute เช่น visible, font.strikethrough');
            $table->text('attribute_value')->comment('ค่าเต็ม เช่น "0~tif(...)"');
            $table->text('condition_expression')->nullable()->comment('expression ที่ใช้');
            $table->string('condition_type', 100)->nullable()->comment('ประเภทเงื่อนไข เช่น strikethrough_when_cancelled');
            $table->text('description')->nullable()->comment('คำอธิบาย');
            $table->timestamps();
            
            // Unique constraint: ไม่ให้ซ้ำกัน
            $table->unique(['frm_file_name', 'object_name', 'attribute_name', 'band_name'], 'unique_condition');
            
            // Indexes for faster queries
            $table->index('frm_file_name');
            $table->index('band_name');
            $table->index(['frm_file_name', 'band_name']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('frm_object_conditional_attributes');
    }
};
