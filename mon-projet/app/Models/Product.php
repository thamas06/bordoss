<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'purchase_price', 'cost_price', 'sale_price', 'stock', 'declared_for_user_id'];

    protected function casts(): array
    {
        return [
            'purchase_price' => 'float', 'cost_price' => 'float', 'sale_price' => 'float', 'profit' => 'float',
            'stock' => 'integer', 'declared_by_user_id' => 'integer', 'declared_for_user_id' => 'integer',
        ];
    }

    public function sales()
    {
        return $this->hasMany(Sale::class);
    }
}
