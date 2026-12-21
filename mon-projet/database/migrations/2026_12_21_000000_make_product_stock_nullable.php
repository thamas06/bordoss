<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Stock vide (null) = illimité ; 0 = épuisé.
 * Avant, 0 voulait dire « illimité » : un produit vendu jusqu'au dernier redevenait illimité.
 * Les produits déjà à 0 gardent leur comportement actuel (illimité).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->integer('stock')->nullable()->default(null)->change();
        });
        DB::table('products')->where('stock', 0)->update(['stock' => null]);
    }

    public function down(): void
    {
        DB::table('products')->whereNull('stock')->update(['stock' => 0]);
        Schema::table('products', function (Blueprint $table) {
            $table->integer('stock')->default(0)->nullable(false)->change();
        });
    }
};
