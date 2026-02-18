<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $newKey = config('api.print_bill_key', 'pb_8f3k9m2x7p5q1w6e4r');
        DB::table('api_settings')->where('key', 'print_bill')->update(['key' => $newKey]);
    }

    public function down(): void
    {
        $newKey = config('api.print_bill_key', 'pb_8f3k9m2x7p5q1w6e4r');
        DB::table('api_settings')->where('key', $newKey)->update(['key' => 'print_bill']);
    }
};
