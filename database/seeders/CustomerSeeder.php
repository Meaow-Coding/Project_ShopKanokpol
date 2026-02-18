<?php

namespace Database\Seeders;

use App\Models\Customer;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class CustomerSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $customers = [
            [
                'code' => 'C001',
                'name' => 'บริษัท เทคโนโลยี จำกัด',
                'phone' => '02-123-4567',
                'email' => 'info@tech.co.th',
                'address' => '123 ถนนสุขุมวิท กรุงเทพมหานคร 10110',
                'tax_id' => '0123456789012',
            ],
            [
                'code' => 'C002',
                'name' => 'ร้านคอมพิวเตอร์ ABC',
                'phone' => '02-234-5678',
                'email' => 'contact@abc.com',
                'address' => '456 ถนนพหลโยธิน กรุงเทพมหานคร 10400',
                'tax_id' => '0234567890123',
            ],
            [
                'code' => 'C003',
                'name' => 'ห้างสรรพสินค้า XYZ',
                'phone' => '02-345-6789',
                'email' => 'sales@xyz.co.th',
                'address' => '789 ถนนรัชดาภิเษก กรุงเทพมหานคร 10320',
                'tax_id' => '0345678901234',
            ],
            [
                'code' => 'C004',
                'name' => 'บริษัท อิเล็กทรอนิกส์ จำกัด',
                'phone' => '02-456-7890',
                'email' => 'info@electronics.co.th',
                'address' => '321 ถนนสีลม กรุงเทพมหานคร 10500',
                'tax_id' => '0456789012345',
            ],
            [
                'code' => 'C005',
                'name' => 'ร้านไอทีเซ็นเตอร์',
                'phone' => '02-567-8901',
                'email' => 'info@itcenter.co.th',
                'address' => '654 ถนนเพชรบุรี กรุงเทพมหานคร 10400',
                'tax_id' => '0567890123456',
            ],
            [
                'code' => 'C006',
                'name' => 'บริษัท ซอฟต์แวร์ จำกัด',
                'phone' => '02-678-9012',
                'email' => 'contact@software.co.th',
                'address' => '987 ถนนพระราม 4 กรุงเทพมหานคร 10110',
                'tax_id' => '0678901234567',
            ],
        ];

        foreach ($customers as $customer) {
            Customer::updateOrCreate(
                ['code' => $customer['code']],
                $customer
            );
        }
    }
}
