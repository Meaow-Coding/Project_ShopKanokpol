<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $key = config('api.print_bill_key', 'pb_8f3k9m2x7p5q1w6e4r');
        DB::table('api_settings')->insertOrIgnore([
            [
                'key' => $key,
                'name' => 'ส่งปริ้นบิล',
                'is_enabled' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    public function down(): void
    {
        $key = config('api.print_bill_key', 'pb_8f3k9m2x7p5q1w6e4r');
        DB::table('api_settings')->where('key', $key)->delete();
    }
};
