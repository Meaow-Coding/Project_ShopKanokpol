<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FrmObjectConditionalAttribute extends Model
{
    protected $fillable = [
        'frm_file_name',
        'object_name',
        'object_type',
        'band_name',
        'attribute_name',
        'attribute_value',
        'condition_expression',
        'condition_type',
        'description',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];
}
