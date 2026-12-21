<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Sale;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        return $this->visibleTo($request)->with('sales')->orderBy('name')->get();
    }

    public function show(Request $request, int $product)
    {
        return $this->visibleTo($request)->with('sales')->findOrFail($product);
    }

    /** Admin et manager. Un manager peut copier les prix d'un produit existant (source_product_id). */
    public function store(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'source_product_id' => 'nullable|integer|exists:products,id',
            'name' => 'required_without:source_product_id|nullable|string|max:255',
            'purchase_price' => 'nullable|numeric|min:0',
            'cost_price' => 'nullable|numeric|min:0',
            'sale_price' => 'nullable|numeric|min:0',
            'stock' => 'nullable|integer|min:0',
            'declared_for_user_id' => ['nullable', 'integer', Rule::exists('users', 'id')->whereNot('role', 'pending')],
        ]);

        $source = isset($data['source_product_id']) ? Product::find($data['source_product_id']) : null;
        $values = [];
        foreach (['name', 'purchase_price', 'cost_price', 'sale_price'] as $field) {
            $values[$field] = $data[$field] ?? $source?->$field ?? ($field === 'name' ? null : 0);
        }

        $product = new Product($values + [
            'stock' => array_key_exists('stock', $data) ? $data['stock'] : null,
            'declared_for_user_id' => $data['declared_for_user_id'] ?? null,
        ]);
        $product->profit = (float) $product->sale_price - (float) $product->cost_price;
        $product->declared_by_user_id = $user->id;
        $product->save();

        return response()->json($product->refresh(), 201);
    }

    public function destroy(Request $request, Product $product)
    {
        $user = $request->user();
        if ($user->role === 'admin' || (int) $product->declared_by_user_id === (int) $user->id) {
            $product->delete();

            return response()->json(['message' => 'Produit supprimé.']);
        }

        return response()->json(['message' => 'Vous ne pouvez supprimer que les produits que vous avez créés.'], 403);
    }

    /** Produits déclarés pour un employé et leurs ventes. */
    public function reportForEmployee(Request $request, $employeeId)
    {
        $user = $request->user();
        $products = Product::where('declared_for_user_id', $employeeId)->get();
        $sales = Sale::whereIn('product_id', $products->pluck('id'))->get();

        $rows = [];
        foreach ($products as $p) {
            foreach ($sales->where('product_id', $p->id) as $s) {
                $rows[] = [
                    'product' => $p->name,
                    'qty' => $s->qty,
                    'total_sale' => $s->total_sale,
                    'total_profit' => $user->role === 'admin' ? $s->total_profit : null,
                    'employee_id' => $employeeId,
                ];
            }
        }

        return response()->json($rows);
    }

    /** Admin et manager voient tout ; les autres, seulement les produits qui leur sont confiés. */
    private function visibleTo(Request $request)
    {
        $user = $request->user();

        return in_array($user->role, ['admin', 'manager'], true)
            ? Product::query()
            : Product::where('declared_for_user_id', $user->id);
    }
}
