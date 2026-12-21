#!/bin/sh
# Démarrage du conteneur (Render). Fonctionne avec MySQL (Aiven), PostgreSQL ou SQLite :
# la connexion est testée par Laravel lui-même, avec la configuration du .env / des variables.
set -u
cd /var/www/html

echo "==> Dossiers de stockage"
mkdir -p storage/framework/sessions storage/framework/views storage/framework/cache/data \
         storage/app/public storage/logs bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache

if [ -z "${APP_KEY:-}" ]; then
    echo "❌ APP_KEY est vide. Générez-la avec « php artisan key:generate --show » et ajoutez-la aux variables d'environnement."
    exit 1
fi

php artisan config:clear >/dev/null 2>&1
php artisan config:cache

echo "==> Attente de la base de données"
TRIES=0
until php -r '
    require "vendor/autoload.php"; $app = require "bootstrap/app.php";
    $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
    Illuminate\Support\Facades\DB::connection()->getPdo();' >/tmp/db-error 2>&1; do
    TRIES=$((TRIES + 1))
    if [ "$TRIES" -ge 15 ]; then
        echo "❌ Connexion impossible à la base après 15 essais :"
        tail -5 /tmp/db-error
        exit 1
    fi
    echo "   essai $TRIES/15, nouvel essai dans 3 s"
    sleep 3
done
echo "✅ Base de données joignable"

echo "==> Migrations (ne suppriment aucune donnée)"
php artisan migrate --force || exit 1

echo "==> Comptes manquants (administrateur de ADMIN_EMAIL)"
php artisan db:seed --force || exit 1

php artisan route:cache
php artisan view:cache

PORT=${PORT:-10000}
sed -i "s/listen [0-9]*;/listen ${PORT};/" /etc/nginx/conf.d/default.conf

echo "==> Démarrage"
exec /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf
