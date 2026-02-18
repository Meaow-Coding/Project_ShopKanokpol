<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('api_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique()->comment('รหัส API เช่น print_bill');
            $table->string('name')->comment('ชื่อแสดงในหน้าเว็บ');
            $table->boolean('is_enabled')->default(true)->comment('เปิดใช้งาน API หรือไม่');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('api_settings');
    }
};
