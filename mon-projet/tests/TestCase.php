<?php

namespace Tests;

use App\Models\Product;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function product(array $values): Product
    {
        $product = new Product;
        $product->forceFill($values + ['purchase_price' => 0, 'cost_price' => 0, 'sale_price' => 0, 'stock' => null]);
        $product->profit = $product->sale_price - $product->cost_price;
        $product->save();

        return $product;
    }
}
