# Instructions pour faire fonctionner l'inscription et la connexion

## Étapes à exécuter dans le terminal

### 1. Backend (Laravel) - Aller dans le dossier mon-projet

```bash
cd "c:/Users/thamas.gbeyihin/Documents/bordoss/mon-projet"
```

### 2. Installer les dépendances Composer
```bash
composer install
```

### 3. Créer la base de données SQLite
```bash
touch database/database.sqlite
```

### 4. Exécuter les migrations
```bash
php artisan migrate:fresh
```

### 5. Démarrer le serveur Laravel
```bash
php artisan serve
```

Le serveur Laravel démarrera sur http://localhost:8000

---

### 6. Frontend (React) - Dans un autre terminal, aller dans frontend

```bash
cd "c:/Users/thamas.gbeyihin/Documents/bordoss/frontend"
```

### 7. Nettoyer les dépendances Node
```bash
rm -rf node_modules package-lock.json
```

### 8. Réinstaller les dépendances npm
```bash
npm install
```

### 9. Démarrer le serveur Vite
```bash
npm run dev
```

Le serveur Vite démarrera sur http://localhost:5173

---

## Tester

1. Ouvre http://localhost:5173 dans le navigateur
2. Clique sur "S'inscrire" pour créer un nouveau compte
3. Remplis le formulaire:
   - Nom: (n'importe quel nom)
   - Email: test@example.com (ou tout autre email)
   - Mot de passe: au moins 6 caractères
   - Confirmer mot de passe: même mot de passe
4. Appuie sur "S'inscrire"
5. Une fois inscrit, clique sur "Connectez-vous"
6. Entre les mêmes identifiants et appuie sur "Se connecter"

✅ Si tout fonctionne, tu seras redirigé vers le tableau de bord Admin

## Résolution des problèmes

### Erreur "This package is ESM only"
Si tu as toujours cette erreur au démarrage de npm run dev:
```bash
npm install vite@latest xlsx@latest
npm run dev
```

### Erreur de base de données
Si les migrations échouent:
```bash
rm database/database.sqlite
touch database/database.sqlite
php artisan migrate
```

### Port déjà utilisé
Si le port 8000 ou 5173 est déjà utilisé:
```bash
# Pour Laravel (utilise un autre port)
php artisan serve --port=8001

# Pour Vite (vérifie le fichier vite.config.js)
```

## Configurations faites

✅ Fichier .env configuré avec SQLite
✅ Configuration CORS activée
✅ Middleware CORS ajouté
✅ Sanctum configuré pour l'authentification par token
✅ AuthController amélioré avec meilleure gestion d'erreurs
✅ Pages Login et Register améliorées avec validation et messages d'erreur
✅ Fonction API register et login améliorées

Tout est prêt! Il te suffit maintenant de lancer les commandes ci-dessus.
