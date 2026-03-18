<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'purchase_price',
        'cost_price',
        'sale_price',
        'profit',
        'initial_stock',
        'stock',
        'total_initial_sale_price',
        'total_current_sale_price',
        'declared_by_user_id',
        'declared_for_user_id'
    ];

    protected $casts = [
        'purchase_price' => 'float',
        'cost_price' => 'float',
        'sale_price' => 'float',
        'profit' => 'float',
        'initial_stock' => 'integer',
        'stock' => 'integer',
        'total_initial_sale_price' => 'float',
        'total_current_sale_price' => 'float',
    ];

    public function sales()
    {
        return $this->hasMany(Sale::class);
    }

    public function getTotalInitialSalePriceAttribute($value)
    {
        if ($value !== null && $value !== 0) {
            return (float)$value;
        }
        return $this->initial_stock * $this->sale_price;
    }

    public function getTotalCurrentSalePriceAttribute($value)
    {
        if ($value !== null && $value !== 0) {
            return (float)$value;
        }
        return $this->stock * $this->sale_price;
    }
}
