<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Schema;

class ApiSetting extends Model
{
    protected $fillable = ['key', 'name', 'is_enabled'];

    protected $casts = [
        'is_enabled' => 'boolean',
    ];

    public static function isEnabled(string $key): bool
    {
        if (! Schema::hasTable('api_settings')) {
            return false;
        }
        try {
            $row = static::where('key', $key)->first();
            return $row ? $row->is_enabled : false;
        } catch (QueryException $e) {
            return false;
        }
    }
}
