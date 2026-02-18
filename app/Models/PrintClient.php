<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PrintClient extends Model
{
    protected $fillable = [
        'name',
        'client_identifier',
        'is_allowed',
        'first_connected_at',
        'last_seen_at',
    ];

    protected $casts = [
        'is_allowed' => 'boolean',
        'first_connected_at' => 'datetime',
        'last_seen_at' => 'datetime',
    ];
}
