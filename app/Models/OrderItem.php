<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class OrderItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_id',
        'line_no',
        'product_id',
        'product_name',
        'quantity',
        'status',
    ];

    /** สถานะรายการ: 1=บันทึกแล้ว 2=รอปริ้น 3=กำลังพิมพ์ 4=สำเร็จแล้ว(ปริ้นเสร็จแล้ว) */
    const STATUS_SAVED = 1;
    const STATUS_WAIT_PRINT = 2;
    const STATUS_PRINTING = 3;
    const STATUS_PRINTED = 4;

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function product()
    {
        return $this->belongsTo(Product::class);
    }
}

