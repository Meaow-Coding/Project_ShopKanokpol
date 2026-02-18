<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BillType;
use App\Models\Order;
use Illuminate\Http\Request;
use Inertia\Inertia;

class BillTypeController extends Controller
{
    public function index()
    {
        $billTypes = BillType::orderBy('sort_order')->orderBy('id')->get();
        $nextCode = $this->getNextBillTypeCode();
        return Inertia::render('Admin/BillTypes/Index', [
            'billTypes' => $billTypes,
            'nextBillTypeCode' => $nextCode,
        ]);
    }

    /** รหัสประเภทบิลถัดไป (B01, B02, ...) สำหรับ placeholder */
    private function getNextBillTypeCode(): string
    {
        $max = BillType::whereRaw("code REGEXP '^B[0-9]+$'")
            ->get()
            ->map(fn ($b) => (int) preg_replace('/^B/i', '', $b->code))
            ->filter()
            ->max();
        $num = ($max ?? 0) + 1;
        return 'B' . str_pad((string) $num, 2, '0', STR_PAD_LEFT);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'code' => 'required|string|max:20|unique:bill_types,code',
            'name' => 'required|string|max:255',
            'sort_order' => 'nullable|integer|min:0',
        ], [
            'code.required' => 'กรุณากรอกรหัสประเภทบิล',
            'code.unique' => 'รหัสนี้มีอยู่ในระบบแล้ว',
            'name.required' => 'กรุณากรอกชื่อประเภทบิล',
        ]);

        BillType::create([
            'code' => $validated['code'],
            'name' => $validated['name'],
            'sort_order' => $validated['sort_order'] ?? 0,
        ]);

        return redirect()->route('admin.bill-types.index')->with('success', 'เพิ่มประเภทบิลเรียบร้อย');
    }

    public function update(Request $request, BillType $billType)
    {
        $validated = $request->validate([
            'code' => 'required|string|max:20|unique:bill_types,code,' . $billType->id,
            'name' => 'required|string|max:255',
            'sort_order' => 'nullable|integer|min:0',
        ], [
            'code.required' => 'กรุณากรอกรหัสประเภทบิล',
            'code.unique' => 'รหัสนี้มีอยู่ในระบบแล้ว',
            'name.required' => 'กรุณากรอกชื่อประเภทบิล',
        ]);

        $billType->update([
            'code' => $validated['code'],
            'name' => $validated['name'],
            'sort_order' => $validated['sort_order'] ?? 0,
        ]);

        return redirect()->route('admin.bill-types.index')->with('success', 'แก้ไขประเภทบิลเรียบร้อย');
    }

    public function destroy(BillType $billType)
    {
        if (Order::where('bill_type_id', $billType->id)->exists()) {
            return redirect()->route('admin.bill-types.index')->with('error', 'ลบไม่ได้ มีออเดอร์ที่ใช้ประเภทบิลนี้อยู่');
        }
        $billType->delete();
        return redirect()->route('admin.bill-types.index')->with('success', 'ลบประเภทบิลเรียบร้อย');
    }
}
