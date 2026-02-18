<div class="p-6 bg-white rounded-lg shadow-md">
    <h3 class="text-xl font-semibold mb-4">Livewire Counter Example</h3>
    <div class="flex items-center gap-4">
        <button 
            wire:click="decrement" 
            class="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition"
        >
            -
        </button>
        <span class="text-2xl font-bold">{{ $count }}</span>
        <button 
            wire:click="increment" 
            class="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
        >
            +
        </button>
    </div>
</div>
