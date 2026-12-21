# Bar Le Cinquantenaire : gestion de caisse

Application de caisse avec quatre rôles : administrateur, manager, caissier et employé.

| Dossier | Contenu |
| --- | --- |
| `mon-projet/` | API Laravel 12 (PHP 8.2+) |
| `frontend/` | Site React (Vite) |

## Lancer en local

Il faut PHP 8.2 ou plus (extensions `pdo_sqlite`, `mbstring`, `openssl`), Composer et Node.js 20 ou plus.

**Terminal 1 : l'API**

```bash
cd mon-projet
composer run setup     # installe, crée .env, la base SQLite et les comptes de démo
php artisan serve      # http://127.0.0.1:8000
```

**Terminal 2 : le site**

```bash
cd frontend
npm install
npm run dev            # ouvrir http://localhost:5173
```

Gardez les deux terminaux ouverts : le site envoie ses requêtes `/api` à Laravel sur le port 8000.

### Comptes de démonstration (local uniquement)

| Rôle | Email | Mot de passe |
| --- | --- | --- |
| Administrateur | admin@cinquantenaire.com | admin123 |
| Manager | manager@cinquantenaire.com | manager123 |
| Caissier | alice@cinquantenaire.com | alice123 |
| Caissier | bob@cinquantenaire.com | bob123 |
| Employé | employe@cinquantenaire.com | employe123 |

Un nouveau compte créé par « S'inscrire » est **en attente**. Un administrateur ou un manager lui attribue un rôle dans **Gestion des utilisateurs**. Un caissier peut aussi activer un compte en attente comme employé. La personne clique ensuite sur **Vérifier mon accès**.

### En cas de problème

- **« Impossible de joindre le serveur »** : l'API n'est pas lancée. Lancez `php artisan serve` dans `mon-projet`.
- **« Erreur du serveur »** : le détail se trouve dans `mon-projet/storage/logs/laravel.log`.
- **Repartir de zéro** : supprimez `mon-projet/database/database.sqlite`, puis relancez `composer run setup`.

## Règles

- **Stock** : laissé vide, il est illimité. À 0, le produit est épuisé et ne peut plus être vendu.
- **Caissier** : il vend uniquement les produits qui lui sont confiés.
- **Admin et manager** : ils voient tous les produits et toutes les ventes. Seul l'administrateur supprime un compte. Il reste toujours au moins un administrateur.

## Tests

```bash
cd mon-projet && php artisan test
```

## Production : API sur Render, base MySQL Aiven

Le modèle de configuration est `mon-projet/.env.production.example`. Sur Render, recopiez ses variables dans **Environment**.

1. Dans la console Aiven, ouvrez votre service MySQL. La section **Connection information** de l'onglet **Overview** donne l'hôte, le port et le mot de passe. Téléchargez aussi le **CA certificate** et placez-le dans `mon-projet/certs/aiven-ca.pem`. Ce certificat est public : il peut rester dans le dépôt.
2. Générez une clé avec `php artisan key:generate --show` et copiez-la dans `APP_KEY`.
3. Renseignez `ADMIN_EMAIL` et `ADMIN_PASSWORD` : ce compte administrateur est créé au premier démarrage. **Aucun compte de démonstration n'est créé en production.**
4. Renseignez dans `CORS_ALLOWED_ORIGINS` l'adresse de votre site (par exemple `https://thamas06.github.io`).

Au démarrage, le conteneur Docker attend la base, applique les migrations sans effacer de données, crée l'administrateur s'il manque, puis lance le serveur.

**Le site sur GitHub Pages** : créez le fichier `frontend/.env.production.local`, ignoré par Git, avec l'adresse de l'API :

```
VITE_API_URL=https://votre-api.onrender.com
```

Puis lancez `npm run deploy` dans `frontend/`.
