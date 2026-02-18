<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use SoftDeletes;
    
    protected $table = 'product';

    protected $fillable = [
        'code',
        'name',
        'price',
        'stock',
        'unit',
        'created_date',
        'updated_date',
    ];

    protected $casts = [
        'price' => 'float',
        'stock' => 'integer',
        'created_date' => 'date',
        'updated_date' => 'date',
    ];

    /**
     * Get the price attribute with proper handling for invalid values
     */
    public function getPriceAttribute($value)
    {
        if ($value === null || $value === '' || $value === 'null') {
            return 0.0;
        }
        
        // Try to convert to float
        $floatValue = filter_var($value, FILTER_VALIDATE_FLOAT);
        
        if ($floatValue === false) {
            return 0.0;
        }
        
        return (float) $floatValue;
    }
}
