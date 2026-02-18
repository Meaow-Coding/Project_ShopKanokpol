<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * ตาราง VAT ต่อออเดอร์ (1 order : 1 vat)
     * vat_type: 1=ไม่ดำเนินการ 2=vat นอก 3=vat ใน
     */
    public function up(): void
    {
        Schema::create('vats', function (Blueprint $table) {
            $table->id();
            $table->string('order_id', 50)->unique();
            $table->unsignedTinyInteger('vat_type')->default(1)->comment('1=ไม่ดำเนินการ 2=vat นอก 3=vat ใน');
            $table->decimal('vat_rate', 5, 2)->default(7.00)->comment('อัตรา VAT %');
            $table->decimal('amount_exclude_vat', 12, 2)->default(0)->comment('ราคาก่อน VAT');
            $table->decimal('vat_amount', 12, 2)->default(0)->comment('ภาษี VAT');
            $table->decimal('amount_include_vat', 12, 2)->default(0)->comment('ราคารวม VAT');
            $table->timestamps();

            $table->foreign('order_id')->references('id')->on('orders')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('vats');
    }
};
