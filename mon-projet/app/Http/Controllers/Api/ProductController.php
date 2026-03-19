<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Product;
use App\Models\Sale;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        if($user->role === 'admin'){
            // Admin sees all products
            return Product::with('sales')->get();
        }elseif($user->role === 'manager'){
            // Manager sees products they declared or products declared for users
            return Product::where('declared_by_user_id', $user->id)
                         ->orWhereNotNull('declared_for_user_id')
                         ->with('sales')
                         ->get();
        }elseif($user->role === 'caissier'){
            // Caissier sees only products declared for them
            return Product::where('declared_for_user_id', $user->id)
                         ->with('sales')
                         ->get();
        }else{
            return response()->json(['message'=>'Forbidden'], 403);
        }
    }

    public function store(Request $request)
    {
        $user = $request->user();
        if(!in_array($user->role, ['admin','manager','caissier'])){
            return response()->json(['message'=>'Forbidden'], 403);
        }

        if($user->role === 'admin'){
            $data = $request->validate([
                'name' => 'required|string',
                'purchase_price' => 'numeric',
                'cost_price' => 'numeric',
                'sale_price' => 'numeric',
                'initial_stock' => 'integer|min:0',
                'stock' => 'integer|min:0',
                'declared_for_user_id' => 'nullable|integer'
            ]);

            $salePrice = $data['sale_price'] ?? 0;
            $costPrice = $data['cost_price'] ?? 0;
            $initialStock = $data['initial_stock'] ?? 0;
            $currentStock = $data['stock'] ?? $initialStock;

            $profit = $salePrice - $costPrice;
            $totalInitialSalePrice = $initialStock * $salePrice;
            $totalCurrentSalePrice = $currentStock * $salePrice;

            $product = Product::create(array_merge(
                $data,
                [
                    'profit' => $profit,
                    'declared_by_user_id' => $user->id,
                    'stock' => $currentStock,
                    'initial_stock' => $initialStock,
                    'total_initial_sale_price' => $totalInitialSalePrice,
                    'total_current_sale_price' => $totalCurrentSalePrice,
                ]
            ));
            return response()->json($product, 201);
        }

        // manager: must provide source_product_id to copy prices, cannot set prices or stock
        if($user->role === 'manager'){
            $data = $request->validate([
                'source_product_id' => 'required|integer|exists:products,id',
                'declared_for_user_id' => 'nullable|integer'
            ]);
            $src = Product::findOrFail($data['source_product_id']);
            $new = Product::create([
                'name' => $src->name,
                'purchase_price' => $src->purchase_price,
                'cost_price' => $src->cost_price,
                'sale_price' => $src->sale_price,
                'profit' => $src->profit,
                'initial_stock' => 0,
                'stock' => 0,
                'total_initial_sale_price' => 0,
                'total_current_sale_price' => 0,
                'declared_by_user_id' => $user->id,
                'declared_for_user_id' => $data['declared_for_user_id'] ?? null,
            ]);
            return response()->json($new, 201);
        }

        // caissier: can only create products for themselves
        if($user->role === 'caissier'){
            $data = $request->validate([
                'name' => 'required|string',
                'sale_price' => 'numeric',
                'initial_stock' => 'integer|min:0',
            ]);

            $salePrice = $data['sale_price'] ?? 0;
            $initialStock = $data['initial_stock'] ?? 0;
            $currentStock = $initialStock;

            $product = Product::create([
                'name' => $data['name'],
                'purchase_price' => 0,
                'cost_price' => 0,
                'sale_price' => $salePrice,
                'profit' => $salePrice,
                'initial_stock' => $initialStock,
                'stock' => $currentStock,
                'total_initial_sale_price' => $initialStock * $salePrice,
                'total_current_sale_price' => $currentStock * $salePrice,
                'declared_by_user_id' => $user->id,
                'declared_for_user_id' => $user->id, // Caissier crée pour lui-même
            ]);
            return response()->json($product, 201);
        }
    }

    public function show(Product $product)
    {
        return $product->load('sales');
    }

    public function update(Request $request, Product $product)
    {
        $user = $request->user();
        if($user->role !== 'admin'){
            return response()->json(['message'=>'Forbidden'], 403);
        }

        $data = $request->validate([
            'name' => 'required|string',
            'purchase_price' => 'numeric',
            'cost_price' => 'numeric',
            'sale_price' => 'numeric',
            'initial_stock' => 'integer|min:0',
            'stock' => 'integer|min:0',
            'declared_for_user_id' => 'nullable|integer'
        ]);

        $salePrice = $data['sale_price'] ?? $product->sale_price;
        $costPrice = $data['cost_price'] ?? $product->cost_price;
        $initialStock = $data['initial_stock'] ?? $product->initial_stock;
        $currentStock = $data['stock'] ?? $product->stock;

        $profit = $salePrice - $costPrice;
        $totalInitialSalePrice = $initialStock * $salePrice;
        $totalCurrentSalePrice = $currentStock * $salePrice;

        $product->update(array_merge($data, [
            'profit' => $profit,
            'stock' => $currentStock,
            'initial_stock' => $initialStock,
            'total_initial_sale_price' => $totalInitialSalePrice,
            'total_current_sale_price' => $totalCurrentSalePrice,
        ]));

        return response()->json($product);
    }

    public function destroy(Request $request, Product $product)
    {
        $user = $request->user();
        if($user->role !== 'admin'){
            return response()->json(['message'=>'Forbidden'], 403);
        }

        $product->delete();
        return response()->json(['message' => 'Produit supprimé']);
    }

    // report per employee: products declared for employee and their sales
    public function reportForEmployee(Request $request, $employeeId)
    {
        $user = $request->user();

        $employee = \App\Models\User::find($employeeId);
        $employeeName = $employee ? $employee->name : null;

        $products = Product::where('declared_for_user_id', $employeeId)->get();
        $sales = Sale::whereIn('product_id', $products->pluck('id'))->get();

        $rows = [];
        foreach($products as $p){
            $salesForP = $sales->where('product_id', $p->id);
            foreach($salesForP as $s){
                $rows[] = [
                    'date' => $s->created_at ? $s->created_at->toDateTimeString() : null,
                    'product' => $p->name,
                    'qty' => $s->qty,
                    'unit_price' => $s->unit_price,
                    'total_sale' => $s->total_sale,
                    'total_profit' => ($user->role==='admin') ? $s->total_profit : null,
                    'employee_id' => $employeeId,
                    'employee' => $employeeName,
                ];
            }
        }
        return response()->json($rows);
    }
}
