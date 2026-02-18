<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('print_clients', function (Blueprint $table) {
            $table->id();
            $table->string('name')->comment('ชื่อเครื่อง/ปลายทาง');
            $table->string('client_identifier')->unique()->comment('รหัสประจำเครื่องจาก request ครั้งแรก');
            $table->boolean('is_allowed')->default(true)->comment('อนุญาตให้ส่งข้อมูลหรือไม่ (ปิดจากเว็บ = false)');
            $table->timestamp('first_connected_at')->nullable()->comment('เชื่อมต่อครั้งแรก');
            $table->timestamp('last_seen_at')->nullable()->comment('เห็นล่าสุด');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('print_clients');
    }
};
