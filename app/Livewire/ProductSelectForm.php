<?php

namespace App\Livewire;

use App\Models\Product;
use App\Models\Order;
use App\Models\OrderItem;
use Livewire\Component;
use Livewire\Attributes\On;

class ProductSelectForm extends Component
{
    public $searchCode = '';
    public $searchName = '';
    public $searchUnit = '';
    public $search = '';
    public $customerName = '';
    public $selectedProducts = [];
    public $quantities = [];
    public $showSummary = false;
    public $summaryText = '';
    public $successMessage = '';
    public $errorMessage = '';
    public $orderId = null;
    public $isEditMode = false;

    public function mount($orderId = null)
    {
        $this->selectedProducts = [];
        $this->quantities = [];

        if ($orderId) {
            $this->orderId = $orderId;
            $this->isEditMode = true;
            $this->loadOrderData();
        }
    }

    protected function loadOrderData()
    {
        $order = Order::with('items')->find($this->orderId);
        
        if ($order) {
            $this->customerName = $order->customer_name ?? '';
            
            foreach ($order->items as $item) {
                $this->selectedProducts[] = $item->product_id;
                $this->quantities[$item->product_id] = $item->quantity;
            }
        }
    }

    public function updatedSearchCode(): void
    {
        $this->syncCombinedSearch();
    }

    public function updatedSearchName(): void
    {
        $this->syncCombinedSearch();
    }

    public function updatedSearchUnit(): void
    {
        $this->syncCombinedSearch();
    }

    public function clearSearch(): void
    {
        $this->searchCode = '';
        $this->searchName = '';
        $this->searchUnit = '';
        $this->search = '';
    }

    protected function syncCombinedSearch(): void
    {
        $parts = [
            trim((string) $this->searchCode),
            trim((string) $this->searchName),
            trim((string) $this->searchUnit),
        ];

        $parts = array_filter($parts, fn ($value) => $value !== '');
        $this->search = implode(' ', $parts);
    }

    public function addProduct($productId)
    {
        if (!in_array($productId, $this->selectedProducts)) {
            $this->selectedProducts[] = $productId;
            $this->quantities[$productId] = 1;
        } else {
            $this->quantities[$productId] = ($this->quantities[$productId] ?? 0) + 1;
        }
    }

    public function removeProduct($productId)
    {
        $key = array_search($productId, $this->selectedProducts);
        if ($key !== false) {
            unset($this->selectedProducts[$key]);
            unset($this->quantities[$productId]);
            $this->selectedProducts = array_values($this->selectedProducts);
        }
    }

    public function incrementQuantity($productId)
    {
        if (isset($this->quantities[$productId])) {
            $this->quantities[$productId]++;
        }
    }

    public function decrementQuantity($productId)
    {
        if (isset($this->quantities[$productId]) && $this->quantities[$productId] > 1) {
            $this->quantities[$productId]--;
        }
    }

    public function adjustQuantity($productId, $amount)
    {
        if (isset($this->quantities[$productId])) {
            $newQuantity = $this->quantities[$productId] + $amount;
            $this->quantities[$productId] = max(1, $newQuantity);
        }
    }

    public function updatedQuantities($value, $key)
    {
        if ($value < 1) {
            $this->quantities[$key] = 1;
        }
    }

    public function confirmOrder()
    {
        if (empty($this->selectedProducts)) {
            $this->errorMessage = 'กรุณาเลือกสินค้าอย่างน้อย 1 รายการ';
            return;
        }

        $this->generateSummaryText();
        $this->showSummary = true;
        $this->dispatch('summary-mode', show: true);
    }

    public function goBack()
    {
        $this->showSummary = false;
        $this->dispatch('summary-mode', show: false);
    }

    #[On('browser-back')]
    public function handleBrowserBack()
    {
        if ($this->showSummary) {
            $this->goBack();
        }
    }

    public function saveOrder()
    {
        if (empty($this->selectedProducts)) {
            $this->errorMessage = 'กรุณาเลือกสินค้าอย่างน้อย 1 รายการ';
            return;
        }

        if ($this->isEditMode && $this->orderId) {
            // โหมดแก้ไข - อัพเดท order ที่มีอยู่
            $order = Order::find($this->orderId);
            
            if (!$order) {
                $this->errorMessage = 'ไม่พบออเดอร์ที่ต้องการแก้ไข';
                return;
            }

            $order->update([
                'customer_name' => $this->customerName ?: 'หน้าร้าน',
            ]);

            // ลบรายการเดิมทั้งหมด
            $order->items()->delete();

            // เพิ่มรายการใหม่
            $lineNo = 1;
            foreach ($this->selectedProducts as $productId) {
                $product = Product::find($productId);
                if ($product) {
                    OrderItem::create([
                        'order_id' => $order->id,
                        'line_no' => $lineNo++,
                        'product_id' => $productId,
                        'product_name' => $product->name,
                        'quantity' => $this->quantities[$productId] ?? 1,
                    ]);
                }
            }

            session()->flash('successMessage', 'อัพเดทออเดอร์สำเร็จ: ' . $order->id);
            return redirect()->route('orders.index');
        } else {
            // โหมดสร้างใหม่
            do {
                $orderId = str_pad(rand(0, 9999999), 7, '0', STR_PAD_LEFT);
            } while (Order::where('id', $orderId)->exists());

            $order = Order::create([
                'id' => $orderId,
                'customer_name' => $this->customerName ?: 'หน้าร้าน',
            ]);

            $lineNo = 1;
            foreach ($this->selectedProducts as $productId) {
                $product = Product::find($productId);
                if ($product) {
                    OrderItem::create([
                        'order_id' => $order->id,
                        'line_no' => $lineNo++,
                        'product_id' => $productId,
                        'product_name' => $product->name,
                        'quantity' => $this->quantities[$productId] ?? 1,
                    ]);
                }
            }

            session()->flash('successMessage', 'บันทึกออเดอร์สำเร็จ: ' . $orderId);
            return redirect()->route('orders.index');
        }
    }

    protected function calculateTotalAmount()
    {
        $total = 0;
        foreach ($this->getSelectedProductsDataProperty() as $product) {
            $quantity = $this->quantities[$product->id] ?? 1;
            $total += $product->price * $quantity;
        }
        return $total;
    }

    protected function generateSummaryText()
    {
        $lines = [];
        
        if (!empty($this->customerName)) {
            $lines[] = "ลูกค้า: {$this->customerName}";
            $lines[] = "";
        }

        $lines[] = "รายการสินค้า:";

        foreach ($this->getSelectedProductsDataProperty() as $index => $product) {
            $quantity = $this->quantities[$product->id] ?? 1;

            $lines[] = ($index + 1) . ". {$product->name}";
            $lines[] = "   {$quantity} {$product->unit}";
        }

        $this->summaryText = implode("\n", $lines);
    }
    
    protected function generateSummaryTextWithPrice()
    {
        $lines = [];
        
        if (!empty($this->customerName)) {
            $lines[] = "ลูกค้า: {$this->customerName}";
            $lines[] = "";
        }

        $lines[] = "รายการสินค้า:";
        $totalAmount = 0;

        foreach ($this->getSelectedProductsDataProperty() as $index => $product) {
            $quantity = $this->quantities[$product->id] ?? 1;
            $unitPrice = $product->price ?? 0;
            $lineTotal = $unitPrice * $quantity;
            $totalAmount += $lineTotal;

            $lines[] = ($index + 1) . ". {$product->name}";
            $lines[] = "   {$quantity} {$product->unit} x " . number_format($unitPrice, 2) . " = " . number_format($lineTotal, 2) . " บาท";
        }

        $lines[] = "";
        $lines[] = "รวมทั้งสิ้น: " . number_format($totalAmount, 2) . " บาท";

        return implode("\n", $lines);
    }
    
    public function downloadSummary()
    {
        $content = $this->generateSummaryTextWithPrice();
        $filename = 'order_summary_' . date('Y-m-d_His') . '.txt';
        
        return response()->streamDownload(function() use ($content) {
            echo $content;
        }, $filename, [
            'Content-Type' => 'text/plain; charset=UTF-8',
        ]);
    }

    public function getProductsProperty()
    {
        if (!$this->hasProductFilters()) {
            return collect();
        }

        $query = Product::query();

        $codeKeywords = $this->extractKeywords($this->searchCode);
        $nameKeywords = $this->extractKeywords($this->searchName);
        $unitKeywords = $this->extractKeywords($this->searchUnit);

        $this->applyKeywordFilter($query, 'code', $codeKeywords, $this->searchCode);
        $this->applyKeywordFilter($query, 'name', $nameKeywords, $this->searchName);
        $this->applyKeywordFilter($query, 'unit', $unitKeywords, $this->searchUnit);

        return $query->orderBy('name')->limit(30)->get();
    }

    public function getSelectedProductsDataProperty()
    {
        if (empty($this->selectedProducts)) {
            return collect();
        }

        return Product::whereIn('id', $this->selectedProducts)->get();
    }

    protected function hasProductFilters(): bool
    {
        return $this->hasValue($this->searchCode)
            || $this->hasValue($this->searchName)
            || $this->hasValue($this->searchUnit)
            || $this->hasValue($this->search);
    }

    protected function hasValue($value): bool
    {
        return !empty(trim((string) $value));
    }

    protected function extractKeywords(?string $input): array
    {
        if (!$this->hasValue($input)) {
            return [];
        }

        $normalized = preg_replace('/\s+/', ' ', trim($input));
        return explode(' ', $normalized);
    }

    protected function applyKeywordFilter($query, string $column, array $keywords, ?string $rawValue = null): void
    {
        if (empty($keywords)) {
            return;
        }

        $normalizedKeywords = array_map(fn ($keyword) => mb_strtolower($keyword), $keywords);
        $hasDuplicates = count(array_unique($normalizedKeywords)) < count($normalizedKeywords);
        
        if ($hasDuplicates && $rawValue !== null) {
            $rawSequenceKeywords = array_map(
                fn ($keyword) => mb_strtolower($keyword),
                $this->extractKeywords($rawValue)
            );
            $pattern = implode('.*?', array_map(fn($k) => preg_quote($k, '/'), $rawSequenceKeywords));
            $query->whereRaw('LOWER(`' . $column . '`) REGEXP ?', [$pattern]);
        } else {
            foreach ($normalizedKeywords as $keyword) {
                $query->whereRaw('LOWER(`' . $column . '`) LIKE ?', ['%' . $keyword . '%']);
            }
        }
    }

    public function render()
    {
        return view('livewire.product-select-form', [
            'products' => $this->products,
            'selectedProductsData' => $this->selectedProductsData,
            'hasProductFilters' => $this->hasProductFilters(),
        ]);
    }
}

