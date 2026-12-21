<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Ne supprime jamais de données : crée seulement les comptes manquants.
 *
 * - Administrateur : ADMIN_EMAIL et ADMIN_PASSWORD du .env (obligatoire en production).
 * - Comptes de démonstration : seulement en local (APP_ENV=local).
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $email = config('app.admin.email');
        $password = config('app.admin.password');

        if ($email && $password) {
            $this->account('Administrateur', $email, $password, 'admin');
        } elseif (! app()->isLocal()) {
            $this->command?->warn('ADMIN_EMAIL et ADMIN_PASSWORD sont vides : aucun administrateur créé.');
        }

        if (app()->isLocal()) {
            $this->account('Administrateur', 'admin@cinquantenaire.com', 'admin123', 'admin');
            $this->account('Manager', 'manager@cinquantenaire.com', 'manager123', 'manager');
            $this->account('Alice', 'alice@cinquantenaire.com', 'alice123', 'caissier');
            $this->account('Bob', 'bob@cinquantenaire.com', 'bob123', 'caissier');
            $this->account('Employé Démo', 'employe@cinquantenaire.com', 'employe123', 'employee');
        }
    }

    private function account(string $name, string $email, string $password, string $role): void
    {
        $user = User::firstOrNew(['email' => mb_strtolower($email)]);
        if (! $user->exists) {
            $user->forceFill(['name' => $name, 'password' => $password, 'role' => $role])->save();
        }
    }
}
