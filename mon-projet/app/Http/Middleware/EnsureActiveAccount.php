<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/**
 * Un compte en attente ne peut rien faire tant qu'un rôle ne lui a pas été attribué.
 * Usage : "active" pour tout compte validé, "active:admin,manager" pour limiter à certains rôles.
 */
class EnsureActiveAccount
{
    public function handle(Request $request, Closure $next, string ...$roles)
    {
        $role = $request->user()?->role;

        if ($role === null || $role === 'pending') {
            return response()->json(['message' => 'Votre compte est en attente de validation par un administrateur.'], 403);
        }
        if ($roles && ! in_array($role, $roles, true)) {
            return response()->json(['message' => 'Action non autorisée pour votre rôle.'], 403);
        }

        return $next($request);
    }
}
