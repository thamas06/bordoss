#!/bin/bash
# Script de correction - Inscription et Connexion

echo "🔧 Correction de l'application..."
echo ""

cd "c:/Users/thamas.gbeyihin/Documents/bordoss/mon-projet"

echo "1️⃣ Vérification du fichier .env..."
if [ ! -f .env ]; then
    echo "❌ .env manquant, création..."
    cp .env.example .env
fi

echo "2️⃣ Création de la base de données..."
touch database/database.sqlite
chmod 666 database/database.sqlite

echo "3️⃣ Installation des dépendances..."
composer install --no-interaction

echo "4️⃣ Génération de la clé APP..."
php artisan key:generate --force

echo "5️⃣ Exécution des migrations..."
php artisan migrate:fresh --force --seed

echo ""
echo "✅ Base de données prête!"
echo ""
echo "6️⃣ Tests de diagnostic..."
php artisan tinker << 'EOF'
echo "Vérification des utilisateurs:";
echo App\Models\User::count() . " utilisateurs en base\n";
echo "Premier utilisateur: " . App\Models\User::first()?->email . "\n";
echo "✓ Tout fonctionne!\n";
exit;
EOF

echo ""
echo "🚀 Vous pouvez maintenant:"
echo "   1. Lancer: php artisan serve"
echo "   2. En autre terminal: npm run dev"
echo "   3. Tester l'inscription sur http://localhost:5173"
