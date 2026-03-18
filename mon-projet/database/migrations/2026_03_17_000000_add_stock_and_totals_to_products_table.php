<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            if (!Schema::hasColumn('products', 'initial_stock')) {
                $table->integer('initial_stock')->default(0);
            }
            if (!Schema::hasColumn('products', 'stock')) {
                $table->integer('stock')->default(0);
            }
            if (!Schema::hasColumn('products', 'total_initial_sale_price')) {
                $table->decimal('total_initial_sale_price', 14, 2)->default(0);
            }
            if (!Schema::hasColumn('products', 'total_current_sale_price')) {
                $table->decimal('total_current_sale_price', 14, 2)->default(0);
            }
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            if (Schema::hasColumn('products', 'total_current_sale_price')) {
                $table->dropColumn('total_current_sale_price');
            }
            if (Schema::hasColumn('products', 'total_initial_sale_price')) {
                $table->dropColumn('total_initial_sale_price');
            }
            if (Schema::hasColumn('products', 'stock')) {
                $table->dropColumn('stock');
            }
            if (Schema::hasColumn('products', 'initial_stock')) {
                $table->dropColumn('initial_stock');
            }
        });
    }
};
