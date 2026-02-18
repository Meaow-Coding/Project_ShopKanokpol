<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use PhpOffice\PhpSpreadsheet\IOFactory;

class CustomerApiController extends Controller
{
    /**
     * รายชื่อลูกค้า — ค้นหาแบบแยกคำ สลับที่ได้
     */
    public function index(Request $request)
    {
        $query = Customer::query();

        $query->orderBy('name');

        // Client-side search: ส่งทั้งหมดเมื่อ all=1 (ค้นหา/แบ่งหน้าทำฝั่ง frontend)
        if ($request->boolean('all')) {
            $customers = $query->get()->map(function ($c) {
                return [
                    'id' => $c->id,
                    'code' => $c->code,
                    'name' => $c->name,
                ];
            });
            return response()->json(['customers' => $customers]);
        }

        $perPage = min(max((int) $request->input('per_page', 100), 1), 100);
        $paginator = $query->paginate($perPage);
        $customers = $paginator->getCollection()->map(function ($c) {
            return [
                'id' => $c->id,
                'code' => $c->code,
                'name' => $c->name,
            ];
        });

        return response()->json([
            'customers' => $customers,
            'pagination' => [
                'total' => $paginator->total(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
            ],
        ]);
    }

    /**
     * เพิ่มลูกค้า
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'code' => 'required|string|max:255|unique:customers,code',
            'name' => 'required|string|max:255',
        ], [
            'code.required' => 'กรุณากรอกรหัสลูกค้า',
            'code.unique' => 'รหัสลูกค้านี้มีอยู่แล้ว',
            'name.required' => 'กรุณากรอกชื่อลูกค้า',
        ]);

        if ($validator->fails()) {
            return response()->json(['success' => false, 'errors' => $validator->errors(), 'message' => 'ข้อมูลไม่ถูกต้อง'], 422);
        }

        $customer = Customer::create($validator->validated());

        return response()->json([
            'success' => true,
            'message' => 'เพิ่มลูกค้าเรียบร้อย',
            'customer' => [
                'id' => $customer->id,
                'code' => $customer->code,
                'name' => $customer->name,
            ],
        ]);
    }

    /**
     * แก้ไขลูกค้า
     */
    public function update(Request $request, $id)
    {
        $customer = Customer::find($id);
        if (!$customer) {
            return response()->json(['success' => false, 'message' => 'ไม่พบลูกค้า'], 404);
        }

        $validator = Validator::make($request->all(), [
            'code' => 'required|string|max:255|unique:customers,code,' . $id,
            'name' => 'required|string|max:255',
        ], [
            'code.required' => 'กรุณากรอกรหัสลูกค้า',
            'code.unique' => 'รหัสลูกค้านี้มีอยู่แล้ว',
            'name.required' => 'กรุณากรอกชื่อลูกค้า',
        ]);

        if ($validator->fails()) {
            return response()->json(['success' => false, 'errors' => $validator->errors(), 'message' => 'ข้อมูลไม่ถูกต้อง'], 422);
        }

        $customer->update($validator->validated());

        return response()->json([
            'success' => true,
            'message' => 'แก้ไขลูกค้าเรียบร้อย',
            'customer' => [
                'id' => $customer->id,
                'code' => $customer->code,
                'name' => $customer->name,
            ],
        ]);
    }

    /**
     * ลบลูกค้า — ลบได้เฉพาะลูกค้าที่ยังไม่มีออเดอร์
     */
    public function destroy($id)
    {
        $customer = Customer::withCount('orders')->find($id);
        if (!$customer) {
            return response()->json(['success' => false, 'message' => 'ไม่พบลูกค้า'], 404);
        }
        if ($customer->orders_count > 0) {
            return response()->json([
                'success' => false,
                'message' => 'ลบไม่ได้ — ลูกค้านี้มีออเดอร์แล้ว (' . $customer->orders_count . ' ออเดอร์)',
            ], 422);
        }
        $customer->delete();
        return response()->json(['success' => true, 'message' => 'ลบลูกค้าเรียบร้อย']);
    }

    /**
     * Import ลูกค้าจาก .xlsx — คอลัมน์: รหัส (code), ชื่อ (name) เท่านั้น (row แรกเป็น header)
     */
    public function import(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:xlsx,xls|max:51200',
        ], [
            'file.required' => 'กรุณาเลือกไฟล์',
            'file.mimes' => 'รองรับเฉพาะไฟล์ .xlsx หรือ .xls',
        ]);

        $file = $request->file('file');
        if (!$file->isValid()) {
            return response()->json(['success' => false, 'message' => 'ไฟล์ไม่ถูกต้อง'], 422);
        }

        try {
            $spreadsheet = IOFactory::load($file->getRealPath());
            $sheet = $spreadsheet->getActiveSheet();
            $rows = $sheet->toArray();
        } catch (\Throwable $e) {
            return response()->json(['success' => false, 'message' => 'อ่านไฟล์ไม่สำเร็จ: ' . $e->getMessage()], 422);
        }

        if (empty($rows) || count($rows) < 2) {
            return response()->json(['success' => false, 'message' => 'ไฟล์ไม่มีข้อมูล (ต้องมี header และอย่างน้อย 1 แถว)'], 422);
        }

        $dataRows = array_slice($rows, 1);
        $inserted = 0;
        $updated = 0;
        $skipped = 0;
        $errors = [];

        foreach ($dataRows as $idx => $row) {
            $rowNum = $idx + 2;
            $row = array_map(function ($v) { return trim((string) ($v ?? '')); }, $row);

            $code = $row[0] ?? '';
            $name = $row[1] ?? '';
            if ($code === '' && $name === '') {
                $skipped++;
                continue;
            }
            if ($code === '') {
                $errors[] = "แถว {$rowNum}: รหัสลูกค้าว่าง";
                continue;
            }
            if ($name === '') {
                $errors[] = "แถว {$rowNum}: ชื่อลูกค้าว่าง";
                continue;
            }

            $existing = Customer::where('code', $code)->first();
            if ($existing) {
                $existing->update(['name' => $name]);
                $updated++;
            } else {
                Customer::create(['code' => $code, 'name' => $name]);
                $inserted++;
            }
        }

        return response()->json([
            'success' => true,
            'message' => "Import เสร็จ: เพิ่ม {$inserted}, แก้ไข {$updated}, ข้าม {$skipped}",
            'inserted' => $inserted,
            'updated' => $updated,
            'skipped' => $skipped,
            'errors' => $errors,
        ]);
    }

    /**
     * ลบลูกค้าทั้งหมด — ลบเฉพาะรายที่ยังไม่มีออเดอร์
     */
    public function deleteAll(Request $request)
    {
        $customers = Customer::withCount('orders')->get();
        $deleted = 0;
        $skipped = 0;
        $skippedNames = [];

        foreach ($customers as $c) {
            if ($c->orders_count > 0) {
                $skipped++;
                $skippedNames[] = $c->name . ' (' . $c->code . ') — ' . $c->orders_count . ' ออเดอร์';
            } else {
                $c->delete();
                $deleted++;
            }
        }

        $message = "ลบลูกค้าได้ {$deleted} ราย";
        if ($skipped > 0) {
            $message .= ", ข้าม {$skipped} ราย (มีออเดอร์แล้ว)";
        }

        return response()->json([
            'success' => true,
            'message' => $message,
            'deleted' => $deleted,
            'skipped' => $skipped,
            'skipped_names' => $skippedNames,
        ]);
    }
}
