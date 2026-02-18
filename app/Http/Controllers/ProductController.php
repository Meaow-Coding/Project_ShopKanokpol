<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ProductController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        // ดึงข้อมูลสินค้าทั้งหมดมา (ไม่ filter, ไม่ paginate) เพื่อให้ client-side search
        // Frontend จะใช้ cache ถ้ามี (จัดการใน Index.jsx)
        $products = Product::withTrashed()
            ->orderBy('created_at', 'desc')
                         ->orderBy('id', 'desc')
            ->get();
        
        // สร้าง Data Version (ETag) จากข้อมูลสินค้า
        // ใช้ hash ของ updated_at ล่าสุด + จำนวนสินค้า + sum of IDs เพื่อตรวจสอบว่ามีการอัพเดทหรือไม่
        // วิธีนี้จะทำให้ version เปลี่ยนเมื่อมีการเพิ่ม/ลบ/แก้ไขสินค้า
        $latestUpdatedAt = $products->max(function ($product) {
            return $product->updated_at?->timestamp ?? $product->created_at?->timestamp ?? 0;
        }) ?? time();
        $productsCount = $products->count();
        $sumOfIds = $products->sum('id');
        $dataVersion = md5($latestUpdatedAt . '_' . $productsCount . '_' . $sumOfIds);
        
        // Map ข้อมูลสินค้า
        $products = $products->map(function ($product) {
            return [
                'id' => $product->id,
                'code' => $product->code,
                'name' => $product->name,
                'price' => (float) $product->price,
                'unit' => $product->unit,
                'is_deleted' => $product->trashed(),
                'created_at' => $product->created_at?->format('Y-m-d H:i:s'),
            ];
        });
        
        return Inertia::render('Products/Index', [
            'products' => $products,
            'dataVersion' => $dataVersion, // ส่ง version ไปให้ frontend เปรียบเทียบ
            'productsCount' => $productsCount,
            'latestUpdatedAt' => $latestUpdatedAt,
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        return Inertia::render('Products/Create');
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'code' => 'required|string|max:255|unique:product,code',
            'name' => 'required|string|max:255',
            'price' => 'required|numeric|min:0',
            'unit' => 'required|string|max:50',
        ], [
            'code.required' => 'กรุณากรอกบาร์โค้ดสินค้า',
            'code.unique' => 'บาร์โค้ดนี้มีอยู่ในระบบแล้ว',
            'name.required' => 'กรุณากรอกชื่อสินค้า',
            'price.required' => 'กรุณากรอกราคา',
            'price.numeric' => 'ราคาต้องเป็นตัวเลข',
            'price.min' => 'ราคาต้องมากกว่าหรือเท่ากับ 0',
            'unit.required' => 'กรุณากรอกหน่วยสินค้า',
        ]);

        Product::create($validated);

        return redirect()->route('products.create')
            ->with('success', 'เพิ่มสินค้าสำเร็จ');
    }

    /**
     * Display the specified resource.
     */
    public function show(Product $product)
    {
        return view('products.show', compact('product'));
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Product $product)
    {
        return Inertia::render('Products/Edit', [
            'product' => [
                'id' => $product->id,
                'code' => $product->code,
                'name' => $product->name,
                'price' => (float) $product->price,
                'unit' => $product->unit,
            ],
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Product $product)
    {
        $validated = $request->validate([
            'code' => 'required|string|max:255|unique:product,code,' . $product->id,
            'name' => 'required|string|max:255',
            'price' => 'required|numeric|min:0',
            'unit' => 'required|string|max:50',
        ], [
            'code.required' => 'กรุณากรอกบาร์โค้ดสินค้า',
            'code.unique' => 'บาร์โค้ดนี้มีอยู่ในระบบแล้ว',
            'name.required' => 'กรุณากรอกชื่อสินค้า',
            'price.required' => 'กรุณากรอกราคา',
            'price.numeric' => 'ราคาต้องเป็นตัวเลข',
            'price.min' => 'ราคาต้องมากกว่าหรือเท่ากับ 0',
            'unit.required' => 'กรุณากรอกหน่วยสินค้า',
        ]);

        $product->update($validated);

        // สร้าง query params สำหรับ redirect กลับ (เก็บค่าค้นหาไว้)
        $queryParams = [];
        if ($request->filled('code')) {
            $queryParams['code'] = $request->code;
        }
        if ($request->filled('name')) {
            $queryParams['name'] = $request->name;
        }
        if ($request->filled('unit')) {
            $queryParams['unit'] = $request->unit;
        }
        if ($request->filled('price')) {
            $queryParams['price'] = $request->price;
        }
        if ($request->filled('status')) {
            $queryParams['status'] = $request->status;
        }
        if ($request->filled('page')) {
            $queryParams['page'] = $request->page;
        }
        
        // ถ้ามี _redirect จาก frontend ให้ใช้แทน
        if ($request->filled('_redirect')) {
            return redirect($request->_redirect)
                ->with('success', 'แก้ไขสินค้าสำเร็จ');
        }

        // ถ้ามี query params ให้ redirect พร้อม query params
        if (!empty($queryParams)) {
            return redirect()->route('products.index', $queryParams)
                ->with('success', 'แก้ไขสินค้าสำเร็จ');
        }

        return redirect()->route('products.index')
            ->with('success', 'แก้ไขสินค้าสำเร็จ');
    }

    /**
     * Remove the specified resource from storage (Soft Delete).
     */
    public function destroy(Product $product)
    {
        $product->delete();

        return redirect()->route('products.index')
            ->with('success', 'ลบสินค้าสำเร็จ');
    }

    /**
     * Search products via AJAX
     */
    public function search(Request $request)
    {
        // ลบ deleted_at จาก request เพื่อป้องกัน parsing error
        $request->request->remove('deleted_at');
        $request->query->remove('deleted_at');
        
        // แสดงทั้งสินค้าที่แสดงและซ่อน
        $query = Product::withTrashed();

        // ค้นหาตามบาร์โค้ด
        if ($request->filled('code')) {
            $query->where('code', 'like', '%' . $request->code . '%');
        }

        // ค้นหาตามชื่อสินค้า (รองรับหลายคำ)
        if ($request->filled('name')) {
            $keywords = preg_split('/\s+/', trim($request->name));
            $query->where(function($q) use ($keywords) {
                foreach ($keywords as $keyword) {
                    if (!empty($keyword)) {
                        $q->where('name', 'like', '%' . $keyword . '%');
                    }
                }
            });
        }

        // ค้นหาตามราคา
        if ($request->filled('price')) {
            $query->where('price', $request->price);
        }

        // ค้นหาตามหน่วย (รองรับหลายคำ)
        if ($request->filled('unit')) {
            $keywords = preg_split('/\s+/', trim($request->unit));
            $query->where(function($q) use ($keywords) {
                foreach ($keywords as $keyword) {
                    if (!empty($keyword)) {
                        $q->where('unit', 'like', '%' . $keyword . '%');
                    }
                }
            });
        }

        // ป้องกันไม่ให้ user เทียบคอลัม deleted_at
        if ($request->has('deleted_at')) {
            $request->query->remove('deleted_at');
        }

        // Filter out deleted_at from query string to prevent parsing errors
        $queryParams = $request->except(['deleted_at', 'page']);
        
        $products = $query->orderBy('created_at', 'desc')
                         ->orderBy('id', 'desc')
                         ->paginate(20)
                         ->appends($queryParams);
        
        $tableRows = view('products.partials.table-rows', compact('products'))->render();
        $pagination = $products->hasPages() ? $products->links()->render() : '';
        
        return response()->json([
            'tableRows' => $tableRows,
            'pagination' => $pagination,
            'total' => $products->total()
        ]);
    }

    /**
     * Toggle product visibility status (แสดง/ซ่อน)
     */
    public function toggleStatus(Product $product)
    {
        // Route model binding จะ resolve product ด้วย withTrashed แล้ว (ตั้งค่าใน AppServiceProvider)

        if ($product->trashed()) {
            // ถ้าถูกซ่อนอยู่ ให้แสดง (restore)
            $product->restore();
            $message = 'แสดงสินค้าแล้ว';
        } else {
            // ถ้าแสดงอยู่ ให้ซ่อน (soft delete)
            $product->delete();
            $message = 'ซ่อนสินค้าแล้ว';
        }

        return redirect()->route('products.index')
            ->with('success', $message);
    }
}
