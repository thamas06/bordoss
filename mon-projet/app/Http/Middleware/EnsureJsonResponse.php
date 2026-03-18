<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureJsonResponse
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Force JSON accept header for API requests
        if ($request->is('api/*')) {
            $request->headers->set('Accept', 'application/json');
        }
        
        try {
            $response = $next($request);
            
            // Ensure JSON content type for API responses
            if ($request->is('api/*') && !$response->headers->has('Content-Type')) {
                $response->headers->set('Content-Type', 'application/json');
            }
            
            return $response;
        } catch (\Exception $e) {
            // Even if there's an exception, return JSON
            return response()->json([
                'message' => 'Server error',
                'error' => $e->getMessage(),
                'debug' => config('app.debug') ? get_class($e) : null,
            ], 500)->header('Content-Type', 'application/json');
        }
    }
}

