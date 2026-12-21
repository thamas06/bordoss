<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_creates_a_pending_account_that_can_log_in(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Awa', 'email' => 'Awa@Example.com', 'password' => 'motdepasse', 'password_confirmation' => 'motdepasse',
            'role' => 'admin',
        ])->assertCreated()->assertJsonPath('user.role', 'pending')->assertJsonMissingPath('user.password');

        $this->postJson('/api/login', ['email' => 'awa@example.com', 'password' => 'motdepasse'])
            ->assertOk()->assertJsonPath('user.role', 'pending')->assertJsonStructure(['token']);
    }

    public function test_wrong_password_gives_a_clear_message(): void
    {
        User::factory()->create(['email' => 'a@b.com']);
        $this->postJson('/api/login', ['email' => 'a@b.com', 'password' => 'mauvais'])
            ->assertUnauthorized()->assertJson(['message' => 'Email ou mot de passe incorrect.']);
    }

    public function test_pending_account_sees_itself_but_nothing_else(): void
    {
        $pending = User::factory()->create(['role' => 'pending']);
        $this->actingAs($pending, 'sanctum');
        $this->getJson('/api/user')->assertOk()->assertJsonPath('role', 'pending');
        foreach (['/api/products', '/api/sales', '/api/users', '/api/reports/stats', '/api/users/1/role'] as $url) {
            (str_ends_with($url, '/role') ? $this->postJson($url, ['role' => 'admin']) : $this->getJson($url))->assertForbidden();
        }
    }

    public function test_admin_activates_a_pending_account(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $pending = User::factory()->create(['role' => 'pending']);
        $this->actingAs($admin, 'sanctum')->postJson("/api/users/{$pending->id}/role", ['role' => 'caissier'])->assertOk();
        $this->assertSame('caissier', $pending->fresh()->role);
    }

    public function test_role_changes_respect_the_hierarchy(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $manager = User::factory()->create(['role' => 'manager']);
        $cashier = User::factory()->create(['role' => 'caissier']);
        $employee = User::factory()->create(['role' => 'employee']);
        $pending = User::factory()->create(['role' => 'pending']);

        // Un manager ne peut ni rétrograder un admin, ni nommer un admin.
        $this->actingAs($manager, 'sanctum')->postJson("/api/users/{$admin->id}/role", ['role' => 'caissier'])->assertForbidden();
        $this->postJson("/api/users/{$employee->id}/role", ['role' => 'admin'])->assertForbidden();
        $this->assertSame('admin', $admin->fresh()->role);

        // Un caissier active seulement un compte en attente, comme employé.
        $this->actingAs($cashier, 'sanctum')->postJson("/api/users/{$employee->id}/role", ['role' => 'employee'])->assertForbidden();
        $this->postJson("/api/users/{$pending->id}/role", ['role' => 'employee'])->assertOk();

        // Un employé ne change aucun rôle, et personne ne change le sien.
        $this->actingAs($employee, 'sanctum')->postJson("/api/users/{$cashier->id}/role", ['role' => 'employee'])->assertForbidden();
        $this->actingAs($admin, 'sanctum')->postJson("/api/users/{$admin->id}/role", ['role' => 'manager'])->assertStatus(422);
    }

    public function test_only_an_admin_deletes_accounts(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $manager = User::factory()->create(['role' => 'manager']);
        $employee = User::factory()->create(['role' => 'employee']);
        $this->actingAs($manager, 'sanctum')->deleteJson("/api/users/{$employee->id}")->assertForbidden();
        $this->actingAs($admin, 'sanctum')->deleteJson("/api/users/{$employee->id}")->assertOk();
        $this->assertNull($employee->fresh());
    }

    public function test_seeder_creates_the_admin_from_the_environment(): void
    {
        $this->app['env'] = 'production';
        config(['app.admin' => ['email' => 'Chef@Example.com', 'password' => 'motdepasse']]);
        $this->artisan('db:seed', ['--force' => true])->assertSuccessful();
        $this->artisan('db:seed', ['--force' => true])->assertSuccessful(); // Relancer ne crée pas de doublon.
        $this->assertSame(['chef@example.com'], User::where('role', 'admin')->pluck('email')->all());
        $this->assertSame(1, User::count());
        $this->postJson('/api/login', ['email' => 'chef@example.com', 'password' => 'motdepasse'])->assertOk();
    }
}
