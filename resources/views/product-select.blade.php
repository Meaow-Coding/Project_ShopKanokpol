@extends('layouts.app')

@section('title', 'เลือกสินค้า')

@push('styles')
<style>
    @media (max-width: 400px) {
        .product-select-form-root {
            font-size: 0.8rem;
        }
        .product-select-form-root input {
            font-size: 0.75rem;
        }
        .product-select-form-root button {
            font-size: 0.7rem;
            padding: 0.25rem 0.5rem;
        }
    }
</style>
@endpush

@section('content')
    <livewire:product-select-form />
@endsection

