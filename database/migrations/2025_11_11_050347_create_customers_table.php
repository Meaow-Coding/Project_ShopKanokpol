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
        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique()->comment('รหัสลูกค้า');
            $table->string('name')->comment('ชื่อลูกค้า');
            $table->string('phone')->nullable()->comment('เบอร์โทรศัพท์');
            $table->string('email')->nullable()->comment('อีเมล');
            $table->text('address')->nullable()->comment('ที่อยู่');
            $table->string('tax_id')->nullable()->comment('เลขประจำตัวผู้เสียภาษี');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('customers');
    }
};
