<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BillType;
use Illuminate\Http\Request;

class BillTypeApiController extends Controller
{
    /**
     * รายการประเภทบิล (สำหรับ dropdown หน้าเลือกลูกค้า+VAT)
     */
    public function index()
    {
        $types = BillType::orderBy('sort_order')->orderBy('id')->get(['id', 'code', 'name', 'sort_order']);
        return response()->json(['bill_types' => $types]);
    }
}
