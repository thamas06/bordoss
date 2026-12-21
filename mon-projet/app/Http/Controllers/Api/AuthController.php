<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /** Rôles qu'un utilisateur peut attribuer, selon son propre rôle. */
    private const ASSIGNABLE = [
        'admin' => ['admin', 'manager', 'caissier', 'employee', 'pending'],
        'manager' => ['caissier', 'employee', 'pending'],
        'caissier' => ['employee'],
    ];

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', mb_strtolower(trim($data['email'])))->first();
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Email ou mot de passe incorrect.'], 401);
        }

        $token = $user->createToken('api-token')->plainTextToken;

        return response()->json(['token' => $token, 'user' => $this->present($user)]);
    }

    public function register(Request $request)
    {
        $request->merge(['email' => mb_strtolower(trim((string) $request->input('email')))]);
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
        ]);

        // Le rôle n'est jamais choisi par la personne qui s'inscrit : un administrateur le donnera.
        $user = new User(['name' => $data['name'], 'email' => $data['email'], 'password' => $data['password']]);
        $user->role = 'pending';
        $user->save();

        $token = $user->createToken('api-token')->plainTextToken;

        return response()->json(['token' => $token, 'user' => $this->present($user)], 201);
    }

    public function me(Request $request)
    {
        return response()->json($this->present($request->user()));
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Déconnecté.']);
    }

    public function users()
    {
        return User::select('id', 'name', 'email', 'role')->orderBy('name')->get();
    }

    public function assignRole(Request $request, $id)
    {
        $actor = $request->user();
        $data = $request->validate(['role' => 'required|string|in:admin,manager,caissier,employee,pending']);
        $role = $data['role'];

        if (! in_array($role, self::ASSIGNABLE[$actor->role] ?? [], true)) {
            return response()->json(['message' => 'Vous ne pouvez pas attribuer ce rôle.'], 403);
        }

        $user = User::find($id);
        if (! $user) {
            return response()->json(['message' => 'Utilisateur introuvable.'], 404);
        }
        if ($user->id === $actor->id) {
            return response()->json(['message' => 'Vous ne pouvez pas changer votre propre rôle.'], 422);
        }
        // Seul un administrateur modifie un administrateur ou un manager.
        if ($actor->role !== 'admin' && in_array($user->role, ['admin', 'manager'], true)) {
            return response()->json(['message' => 'Seul un administrateur peut modifier ce compte.'], 403);
        }
        // Un caissier ne peut qu'activer un compte en attente.
        if ($actor->role === 'caissier' && $user->role !== 'pending') {
            return response()->json(['message' => 'Vous ne pouvez activer que des comptes en attente de validation.'], 403);
        }
        // On garde toujours au moins un administrateur.
        if ($user->role === 'admin' && $role !== 'admin' && User::where('role', 'admin')->count() === 1) {
            return response()->json(['message' => 'Il doit rester au moins un administrateur.'], 422);
        }

        $user->role = $role;
        $user->save();

        return response()->json(['message' => 'Rôle mis à jour.', 'user' => $this->present($user)]);
    }

    public function deleteUser(Request $request, $id)
    {
        if ((string) $request->user()->id === (string) $id) {
            return response()->json(['message' => 'Vous ne pouvez pas supprimer votre propre compte.'], 422);
        }

        $user = User::find($id);
        if (! $user) {
            return response()->json(['message' => 'Utilisateur introuvable.'], 404);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json(['message' => 'Utilisateur supprimé.']);
    }

    private function present(User $user): array
    {
        return $user->only('id', 'name', 'email', 'role');
    }
}
