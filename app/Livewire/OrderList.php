<?php

namespace App\Livewire;

use App\Models\Order;
use Livewire\Component;
use Livewire\WithPagination;

class OrderList extends Component
{
    use WithPagination;

    public $search = '';
    public $dateFrom = '';
    public $dateTo = '';
    public $expandedOrders = [];

    protected $paginationTheme = 'tailwind';

    protected $queryString = [
        'search' => ['except' => ''],
        'dateFrom' => ['except' => ''],
        'dateTo' => ['except' => ''],
        'page' => ['except' => 1],
    ];

    public function updatingSearch(): void
    {
        $this->resetPage();
    }

    public function updatingDateFrom(): void
    {
        $this->resetPage();
    }

    public function updatingDateTo(): void
    {
        $this->resetPage();
    }

    public function toggleOrderDetails($orderId): void
    {
        $orderId = (string) $orderId;

        if (in_array($orderId, $this->expandedOrders, true)) {
            $this->expandedOrders = array_values(array_filter(
                $this->expandedOrders,
                fn ($id) => $id !== $orderId
            ));
        } else {
            $this->expandedOrders[] = $orderId;
        }
    }

    public function render()
    {
        $orders = Order::with(['items.product'])
            ->when(
                trim($this->search) !== '',
                function ($query) {
                    $keywords = preg_split('/\s+/', trim($this->search), -1, PREG_SPLIT_NO_EMPTY);

                    foreach ($keywords as $keyword) {
                        $query->where(function ($subQuery) use ($keyword) {
                            $subQuery->where('id', 'like', '%' . $keyword . '%')
                                ->orWhere('customer_name', 'like', '%' . $keyword . '%')
                                ->orWhereHas('items', function ($itemQuery) use ($keyword) {
                                    $itemQuery->where('product_name', 'like', '%' . $keyword . '%');
                                });
                        });
                    }
                }
            )
            ->when(
                !empty($this->dateFrom),
                function ($query) {
                    $query->whereDate('created_at', '>=', $this->dateFrom);
                }
            )
            ->when(
                !empty($this->dateTo),
                function ($query) {
                    $query->whereDate('created_at', '<=', $this->dateTo);
                }
            )
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(10);

        return view('livewire.order-list', [
            'orders' => $orders,
        ]);
    }
}

