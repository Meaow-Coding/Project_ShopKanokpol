@extends('layouts.app')

@section('title', 'แก้ไขออเดอร์ #' . $order->id)

@section('content')
    @if(session('successMessage'))
        <div class="max-w-6xl mx-auto mt-4 mb-4 px-4">
            <div class="rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                {{ session('successMessage') }}
            </div>
        </div>
    @endif
    <livewire:product-select-form :orderId="$order->id" />
@endsection
