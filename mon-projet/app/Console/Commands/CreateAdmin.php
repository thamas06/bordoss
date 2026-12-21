<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

class CreateAdmin extends Command
{
    protected $signature = 'app:admin {email}';

    protected $description = 'Créer un administrateur, ou donner le rôle admin à un compte existant et changer son mot de passe';

    public function handle(): int
    {
        $email = mb_strtolower(trim($this->argument('email')));
        $password = $this->secret('Mot de passe (8 caractères minimum)');
        $check = Validator::make(['email' => $email, 'password' => $password], ['email' => 'required|email', 'password' => 'required|min:8']);
        if ($check->fails()) {
            $this->error($check->errors()->first());

            return self::FAILURE;
        }

        $user = User::firstOrNew(['email' => $email]);
        $user->forceFill(['name' => $user->name ?: 'Administrateur', 'password' => $password, 'role' => 'admin'])->save();
        $this->info("Administrateur prêt : {$email}");

        return self::SUCCESS;
    }
}
