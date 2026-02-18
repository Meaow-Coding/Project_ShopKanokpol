@extends('layouts.app')

@section('title', 'รายการออเดอร์ที่บันทึก')

@section('content')
    @if(session('successMessage'))
        <div class="max-w-5xl mx-auto mt-4">
            <div class="rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                {{ session('successMessage') }}
            </div>
        </div>
    @endif
    <livewire:order-list />
@endsection

