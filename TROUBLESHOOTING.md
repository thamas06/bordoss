# 🔧 Guide de Dépannage - Erreur JSON

## Erreur: "Failed to execute 'json' on 'Response': Unexpected end of JSON input"

Cette erreur signifie que la réponse du serveur n'est pas du JSON valide.

### ✅ Étapes de résolution

#### 1. **Vérifier que le serveur Laravel fonctionne**
```bash
cd "c:/Users/thamas.gbeyihin/Documents/bordoss/mon-projet"
php artisan serve
```

Vous devriez voir: `Server running at http://127.0.0.1:8000`

Si erreur: 
- Les dépendances ne sont pas installées: `composer install`
- La base de données n'existe pas: `touch database/database.sqlite && php artisan migrate:fresh`

#### 2. **Tester l'API directement**
Ouvrez un terminal et exécutez:
```bash
curl -X POST http://localhost:8000/api/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@example.com","password":"password123","password_confirmation":"password123"}'
```

Vous devriez recevoir une réponse JSON (pas du HTML).

Si vous recevez du HTML d'erreur:
- Lancez: `php artisan migrate:fresh`
- Vérifiez que le fichier `.env` existe
- Vérifiez que `database/database.sqlite` existe

#### 3. **Tester avec le diagnostic frontend**
1. Assurez-vous que le frontend fonctionne: `npm run dev` dans le dossier frontend
2. Ouvrez http://localhost:5173/test-api.html
3. Observez les logs pour voir où ça échoue

#### 4. **Vérifier les logs Laravel**
```bash
# Affiche les logs du serveur en temps réel
php artisan pail
```

Cherchez les erreurs "500" ou "exception".

#### 5. **Réinstaller complètement**

Si rien ne fonctionne, réinstallez tout:

**Backend:**
```bash
cd "c:/Users/thamas.gbeyihin/Documents/bordoss/mon-projet"

# Nettoyer
rm database/database.sqlite
rm -rf vendor

# Réinstaller
composer install
touch database/database.sqlite
php artisan migrate:fresh --seed
php artisan serve
```

**Frontend:**
```bash
cd "c:/Users/thamas.gbeyihin/Documents/bordoss/frontend"

# Nettoyer
rm -rf node_modules package-lock.json

# Réinstaller
npm install
npm run dev
```

### 🔍 Points de vérification

| Point | Commande | Résultat attendu |
|-------|----------|-----------------|
| Composer installé | `composer --version` | Version 2.x.x |
| PHP fonctionne | `php --version` | 8.2+ |
| Laravel serve | `php artisan serve` | Server running at 127.0.0.1:8000 |
| BD crée | `ls database/database.sqlite` | Le fichier existe |
| Tables créées | `php artisan migrate --list` | Aucune pending |
| Vite serve | `npm run dev` | Vite running at localhost:5173 |
| Proxy fonctionne | http://localhost:5173/api/user | 401 (normal si pas auth) |

### 📝 Logs à chercher

1. **Dans `php artisan pail`** - Les erreurs du serveur Laravel
2. **F12 > Console** - Les erreurs JavaScript du frontend
3. **F12 > Network** - Voir les réponses exactes de l'API

### 💡 Solutions communes

**"CORS policy"**
→ Vérifiez que le proxy Vite pointe vers `http://localhost:8000`

**"Route not found"**
→ Vérifiez que `routes/api.php` contient les bonnes routes

**"Column not found: role"**
→ Lancez `php artisan migrate:fresh`

**"Unexpected end of JSON"**
→ Lancez les tests de diagnostic avec `test-api.html`

### 🚀 Utiliser le fichier de test

1. Ouvrez http://localhost:5173/test-api.html
2. Attendez que les tests s'exécutent
3. Observez les résultats verts (OK) ou rouges (erreur)
4. Copiez les logs et partagez-les pour du support

---

**Besoin d'aide?** Copiez tous les logs (F12 > Console) et partagez-les!
