<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Sale;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class SaleController extends Controller
{
    public function store(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'product_id' => 'required|integer|exists:products,id',
            'employee_id' => ['nullable', 'integer', Rule::exists('users', 'id')->whereNot('role', 'pending')],
            'qty' => 'required|integer|min:1|max:100000',
        ]);
        $qty = $data['qty'];

        // Verrou sur le produit : deux ventes simultanées ne peuvent pas vendre le même dernier article.
        $result = DB::transaction(function () use ($data, $user, $qty) {
            $product = Product::lockForUpdate()->findOrFail($data['product_id']);

            if (! in_array($user->role, ['admin', 'manager'], true) && (int) $product->declared_for_user_id !== (int) $user->id) {
                return response()->json(['message' => 'Ce produit ne vous est pas confié.'], 403);
            }
            // Stock vide = illimité.
            if ($product->stock !== null) {
                if ($product->stock < $qty) {
                    return response()->json(['message' => 'Stock insuffisant. Stock disponible: '.$product->stock], 400);
                }
                $product->stock -= $qty;
                $product->save();
            }

            return Sale::create([
                'product_id' => $product->id,
                'employee_id' => $data['employee_id'] ?? $user->id,
                'created_by' => $user->id,
                'qty' => $qty,
                'unit_price' => (float) $product->sale_price,
                'total_sale' => (float) $product->sale_price * $qty,
                'total_profit' => (float) $product->profit * $qty,
            ]);
        });
        if (! $result instanceof Sale) {
            return $result;
        }
        $sale = $result;

        // Charger les relations pour avoir les noms
        $sale->load(['product', 'employee', 'createdBy']);

        return response()->json([
            'id' => $sale->id,
            'product_id' => $sale->product_id,
            'employee_id' => $sale->employee_id,
            'created_by' => $sale->created_by,
            'qty' => (int) $sale->qty,
            'unit_price' => (float) $sale->unit_price,
            'total_sale' => (float) $sale->total_sale,
            'total_profit' => (float) $sale->total_profit,
            'created_at' => $sale->created_at,
            'productName' => $sale->product?->name ?? 'Inconnu',
            'employeeName' => $sale->employee?->name ?? 'N/A',
            'createdByName' => $sale->createdBy?->name ?? 'N/A',
            'is_self_sale' => (int) $sale->employee_id === (int) $sale->created_by,
        ], 201);
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $oneYearAgo = now()->subYear();

        if (in_array($user->role, ['admin', 'manager'])) {
            $sales = Sale::with(['product', 'employee', 'createdBy'])
                ->where('created_at', '>=', $oneYearAgo)
                ->orderBy('created_at', 'desc')
                ->get();
        } else {
            // Ventes où employee_id = user.id OU ventes créées par l'utilisateur OU ventes sur les produits assignés à cet utilisateur
            $assignedProductIds = Product::where('declared_for_user_id', $user->id)->pluck('id');
            $sales = Sale::with(['product', 'employee', 'createdBy'])
                ->where(function ($q) use ($user, $assignedProductIds) {
                    $q->where('employee_id', $user->id)
                        ->orWhere('created_by', $user->id)
                        ->orWhereIn('product_id', $assignedProductIds);
                })
                ->orderBy('created_at', 'desc')
                ->get();
        }

        return response()->json($sales->map(function ($s) {
            return [
                'id' => $s->id,
                'product_id' => $s->product_id,
                'employee_id' => $s->employee_id,
                'created_by' => $s->created_by,
                'qty' => (int) $s->qty,
                'unit_price' => (float) $s->unit_price,
                'total_sale' => (float) $s->total_sale,
                'total_profit' => (float) $s->total_profit,
                'created_at' => $s->created_at,
                'productName' => $s->product?->name ?? 'Inconnu',
                'employeeName' => $s->employee?->name ?? 'N/A',
                'createdByName' => $s->createdBy?->name ?? 'N/A',
                // true si la vente est faite par la personne pour elle-même (pas au nom d'un autre)
                'is_self_sale' => (int) $s->employee_id === (int) $s->created_by,
            ];
        }));
    }

    public function stats(Request $request)
    {
        $user = $request->user();
        $oneYearAgo = now()->subYear();

        if (in_array($user->role, ['admin', 'manager'])) {
            $sales = Sale::with(['product', 'employee', 'createdBy'])
                ->where('created_at', '>=', $oneYearAgo)
                ->orderBy('created_at', 'desc')
                ->get();
        } else {
            $assignedProductIds = Product::where('declared_for_user_id', $user->id)->pluck('id');
            $sales = Sale::with(['product', 'employee', 'createdBy'])
                ->where(function ($q) use ($user, $assignedProductIds) {
                    $q->where('employee_id', $user->id)
                        ->orWhere('created_by', $user->id)
                        ->orWhereIn('product_id', $assignedProductIds);
                })
                ->orderBy('created_at', 'desc')
                ->get();
        }

        $summary = [
            'total_sales' => (float) $sales->sum('total_sale'),
            'total_profit' => (float) $sales->sum('total_profit'),
            'total_qty' => (int) $sales->sum('qty'),
            'sales_count' => $sales->count(),
        ];

        $byEmployee = $sales->groupBy('employee_id')->map(function ($group, $employeeId) {
            return [
                'employee_id' => $employeeId,
                'employee_name' => $group->first()->employee?->name ?? null,
                'total_sales' => (float) $group->sum('total_sale'),
                'total_profit' => (float) $group->sum('total_profit'),
                'total_qty' => (int) $group->sum('qty'),
                'sales_count' => $group->count(),
            ];
        })->values();

        return response()->json([
            'summary' => $summary,
            'by_employee' => $byEmployee,
            'sales' => $sales->map(function ($s) {
                return [
                    'id' => $s->id,
                    'product_id' => $s->product_id,
                    'employee_id' => $s->employee_id,
                    'created_by' => $s->created_by,
                    'qty' => (int) $s->qty,
                    'unit_price' => (float) $s->unit_price,
                    'total_sale' => (float) $s->total_sale,
                    'total_profit' => (float) $s->total_profit,
                    'created_at' => $s->created_at,
                    'productName' => $s->product?->name ?? 'Inconnu',
                    'employeeName' => $s->employee?->name ?? 'N/A',
                    'createdByName' => $s->createdBy?->name ?? 'N/A',
                ];
            }),
        ]);
    }
}
