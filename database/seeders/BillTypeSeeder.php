<?php

namespace Database\Seeders;

use App\Models\BillType;
use Illuminate\Database\Seeder;

class BillTypeSeeder extends Seeder
{
    public function run(): void
    {
        BillType::firstOrCreate(
            ['code' => 'B01'],
            ['name' => 'บิลเงินสด', 'sort_order' => 0]
        );
    }
}
