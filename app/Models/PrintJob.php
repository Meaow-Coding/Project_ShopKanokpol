<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PrintJob extends Model
{
    const STATUS_PENDING = 'pending';
    const STATUS_PULLED = 'pulled';

    protected $fillable = [
        'order_id',
        'bill_type',
        'customer_name',
        'total_amount',
        'status',
        'pulled_at',
    ];

    protected $casts = [
        'total_amount' => 'decimal:2',
        'pulled_at' => 'datetime',
    ];

    public function order()
    {
        return $this->belongsTo(Order::class, 'order_id', 'id');
    }
}
