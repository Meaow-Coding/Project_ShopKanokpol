<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $products = [
            [
                'code' => 'P001',
                'name' => 'โน้ตบุ๊ก ASUS',
                'price' => 25000.00,
                'stock' => 50,
                'unit' => 'เครื่อง',
            ],
            [
                'code' => 'P002',
                'name' => 'เมาส์ Logitech',
                'price' => 890.00,
                'stock' => 100,
                'unit' => 'ตัว',
            ],
            [
                'code' => 'P003',
                'name' => 'คีย์บอร์ด Mechanical',
                'price' => 2500.00,
                'stock' => 75,
                'unit' => 'ตัว',
            ],
            [
                'code' => 'P004',
                'name' => 'จอมอนิเตอร์ 27 นิ้ว',
                'price' => 12000.00,
                'stock' => 30,
                'unit' => 'เครื่อง',
            ],
            [
                'code' => 'P005',
                'name' => 'หูฟัง Sony',
                'price' => 3500.00,
                'stock' => 60,
                'unit' => 'คู่',
            ],
            [
                'code' => 'P006',
                'name' => 'เว็บแคม HD',
                'price' => 1500.00,
                'stock' => 80,
                'unit' => 'ตัว',
            ],
            [
                'code' => 'P007',
                'name' => 'ลำโพง Bluetooth',
                'price' => 2200.00,
                'stock' => 45,
                'unit' => 'ตัว',
            ],
            [
                'code' => 'P008',
                'name' => 'พัดลมตั้งพื้น',
                'price' => 1200.00,
                'stock' => 90,
                'unit' => 'ตัว',
            ],
        ];

        foreach ($products as $product) {
            Product::updateOrCreate(
                ['code' => $product['code']],
                $product
            );
        }
    }
}
