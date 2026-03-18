<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Sale;
use App\Models\Product;

class SaleController extends Controller
{
    public function store(Request $request)
    {
        $user = $request->user();
        if(!in_array($user->role, ['admin','manager','caissier'])){
            return response()->json(['message'=>'Forbidden'], 403);
        }

        $data = $request->validate([
            'product_id' => 'required|integer|exists:products,id',
            'employee_id' => 'nullable|integer|exists:users,id',
            'qty' => 'required|integer|min:1'
        ]);

        $product = Product::findOrFail($data['product_id']);
        $qty = $data['qty'];

        // ensure sufficient stock
        if($product->stock < $qty){
            return response()->json(['message' => 'Insufficient stock'], 400);
        }

        // compute prices and profits (always based on the latest product prices)
        $unitPrice = $product->sale_price;
        $unitCost = $product->cost_price;
        $unitProfit = $unitPrice - $unitCost;
        $totalSale = $unitPrice * $qty;
        $totalProfit = $unitProfit * $qty;

        // decrement stock and update remaining sale potential
        $currentSaleValue = $product->total_current_sale_price ?? ($product->stock * $product->sale_price);
        $product->stock = max(0, $product->stock - $qty);
        $product->total_current_sale_price = max(0, $currentSaleValue - $totalSale);
        $product->save();

        $sale = Sale::create([
            'product_id' => $product->id,
            'employee_id' => $data['employee_id'] ?? null,
            'qty' => $qty,
            'unit_price' => $unitPrice,
            'total_sale' => $totalSale,
            'total_profit' => $totalProfit,
        ]);

        return response()->json($sale->load('product', 'employee'), 201);
    }

    public function index(Request $request)
    {
        $user = $request->user();

        if($user->role === 'admin'){
            // Admin sees all sales
            return Sale::with(['product', 'employee'])->get();
        }elseif($user->role === 'manager'){
            // Manager sees sales from products declared for users under their management
            // For now, let's assume manager can see all sales (or filter by their own products)
            // You can adjust this logic based on your business rules
            return Sale::with(['product', 'employee'])->get();
        }elseif($user->role === 'caissier'){
            // Caissier sees only their own sales (where they are the employee_id)
            return Sale::where('employee_id', $user->id)->with(['product', 'employee'])->get();
        }else{
            return response()->json(['message'=>'Forbidden'], 403);
        }
    }
}
