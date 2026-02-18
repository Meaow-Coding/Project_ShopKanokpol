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
        Schema::table('users', function (Blueprint $table) {
            // เพิ่ม username และทำให้ unique
            $table->string('username')->unique()->after('id');
            
            // เพิ่ม role และ is_active
            $table->enum('role', ['admin', 'staff'])->default('staff')->after('password');
            $table->boolean('is_active')->default(true)->after('role');
            
            // ลบ email และ email_verified_at ถ้าไม่ใช้
            $table->dropUnique(['email']);
            $table->dropColumn(['email', 'email_verified_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // คืนค่ากลับ
            $table->string('email')->unique();
            $table->timestamp('email_verified_at')->nullable();
            $table->dropColumn(['username', 'role', 'is_active']);
        });
    }
};
