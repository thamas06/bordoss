<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\SaleController;
use Illuminate\Support\Facades\Route;

// Connexion et inscription
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');

Route::middleware('auth:sanctum')->group(function () {
    // Accessibles aussi à un compte en attente, pour qu'il voie son état et se déconnecte.
    Route::get('/user', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::middleware('active')->group(function () {
        Route::get('/products', [ProductController::class, 'index']);
        Route::get('/products/{product}', [ProductController::class, 'show']);
        Route::get('/sales', [SaleController::class, 'index']);
        Route::post('/sales', [SaleController::class, 'store']);
        Route::get('/reports/stats', [SaleController::class, 'stats']);
        Route::get('/users', [AuthController::class, 'users']);
    });

    Route::middleware('active:admin,manager,caissier')->group(function () {
        Route::post('/users/{id}/role', [AuthController::class, 'assignRole']);
    });

    Route::middleware('active:admin,manager')->group(function () {
        Route::post('/products', [ProductController::class, 'store']);
        Route::delete('/products/{product}', [ProductController::class, 'destroy']);
        Route::get('/reports/employee/{employeeId}', [ProductController::class, 'reportForEmployee']);
    });

    Route::delete('/users/{id}', [AuthController::class, 'deleteUser'])->middleware('active:admin');
});
