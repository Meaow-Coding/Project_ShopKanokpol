<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Vat extends Model
{
    protected $table = 'vats';

    protected $fillable = [
        'order_id',
        'vat_type',
        'vat_rate',
        'amount_exclude_vat',
        'vat_amount',
        'amount_include_vat',
    ];

    protected $casts = [
        'vat_rate' => 'decimal:2',
        'amount_exclude_vat' => 'decimal:2',
        'vat_amount' => 'decimal:2',
        'amount_include_vat' => 'decimal:2',
    ];

    /** ไม่ดำเนินการ */
    const TYPE_NONE = 1;
    /** VAT นอก (ราคาไม่รวม VAT, ราคารวม = ราคา × 1.07) */
    const TYPE_EXCLUDE = 2;
    /** VAT ใน (ราคารวม VAT แล้ว, ราคาก่อน VAT = ราคารวม ÷ 1.07) */
    const TYPE_INCLUDE = 3;

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'order_id', 'id');
    }

    /**
     * คำนวณยอดจากราคารวมออเดอร์ (order total) ตาม vat_type
     */
    public static function calculateFromOrderTotal(float $orderTotal, int $vatType, float $vatRate = 7.0): array
    {
        $rate = $vatRate / 100;
        switch ($vatType) {
            case self::TYPE_NONE:
                return [
                    'amount_exclude_vat' => $orderTotal,
                    'vat_amount' => 0,
                    'amount_include_vat' => $orderTotal,
                ];
            case self::TYPE_EXCLUDE:
                $vatAmount = round($orderTotal * $rate, 2);
                return [
                    'amount_exclude_vat' => $orderTotal,
                    'vat_amount' => $vatAmount,
                    'amount_include_vat' => $orderTotal + $vatAmount,
                ];
            case self::TYPE_INCLUDE:
                $amountExclude = round($orderTotal / (1 + $rate), 2);
                $vatAmount = round($orderTotal - $amountExclude, 2);
                return [
                    'amount_exclude_vat' => $amountExclude,
                    'vat_amount' => $vatAmount,
                    'amount_include_vat' => $orderTotal,
                ];
            default:
                return [
                    'amount_exclude_vat' => $orderTotal,
                    'vat_amount' => 0,
                    'amount_include_vat' => $orderTotal,
                ];
        }
    }
}
