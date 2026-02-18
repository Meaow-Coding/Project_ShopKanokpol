<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BillType extends Model
{
    protected $fillable = ['code', 'name', 'sort_order'];

    public function orders()
    {
        return $this->hasMany(Order::class, 'bill_type_id', 'id');
    }
}
