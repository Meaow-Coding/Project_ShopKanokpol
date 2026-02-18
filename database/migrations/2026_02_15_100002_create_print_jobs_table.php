<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('print_jobs', function (Blueprint $table) {
            $table->id();
            $table->string('order_id')->comment('รหัสออเดอร์');
            $table->string('bill_type')->default('bill')->comment('ประเภทบิล เช่น bill, receipt');
            $table->string('customer_name')->nullable()->comment('ชื่อลูกค้า');
            $table->decimal('total_amount', 12, 2)->default(0)->comment('ยอดรวม');
            $table->string('status')->default('pending')->comment('pending=รอดึง, pulled=ดึงแล้ว');
            $table->timestamp('pulled_at')->nullable()->comment('เวลาที่ดึงล่าสุด');
            $table->timestamps();

            $table->index(['status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('print_jobs');
    }
};
