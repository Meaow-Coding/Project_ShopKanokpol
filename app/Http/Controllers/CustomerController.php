<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;

class CustomerController extends Controller
{
    /**
     * แสดงหน้ารายชื่อลูกค้า (จัดการลูกค้า)
     */
    public function index(Request $request)
    {
        return Inertia::render('Admin/Customers/Index');
    }
}
