<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;

class ProductApiController extends Controller
{
    public function search(Request $request)
    {
        // ... code ...
    }

    public function all()
    {
        $products = Product::orderBy('name')->get();

        return response()->json([
            'products' => $products->map(function ($product) {
                return [
                    'id' => $product->id,
                    'code' => $product->code,
                    'name' => $product->name,
                    'price' => (float) $product->price,
                    'unit' => $product->unit,
                ];
            }),
        ]);
    }

    public function getByIds(Request $request)
    {
        $ids = $request->input('ids', []);
        
        if (empty($ids) || !is_array($ids)) {
            return response()->json(['products' => []]);
        }

        $products = Product::whereIn('id', $ids)->get();

        return response()->json([
            'products' => $products->map(function ($product) {
                return [
                    'id' => $product->id,
                    'code' => $product->code,
                    'name' => $product->name,
                    'price' => (float) $product->price,
                    'unit' => $product->unit,
                ];
            }),
        ]);
    }

    protected function extractKeywords(?string $input): array
    {
        if (empty(trim((string) $input))) {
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
}
