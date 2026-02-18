<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // สร้าง Admin Account
        User::create([
            'username' => 'admin',
            'password' => Hash::make('1234'),
            'name' => 'Administrator',
            'role' => 'admin',
            'is_active' => true,
        ]);
    }
}
