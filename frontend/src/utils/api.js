const TOKEN_KEY = 'gd_api_token'

// Vide en développement : Vite redirige /api vers Laravel (vite.config.js).
// En production, l'adresse de l'API (ex. https://mon-api.onrender.com), définie au moment du build.
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

/** Transforme une réponse ou une panne réseau en message lisible. */
async function failure(res, fallback){
  if(!res) return new Error("Impossible de joindre le serveur. Vérifiez que l'API Laravel est lancée (php artisan serve).")
  const data = await res.json().catch(() => null)
  if(data?.errors){
    const first = Object.values(data.errors)[0]
    return new Error(Array.isArray(first) ? first[0] : first)
  }
  if(res.status === 429) return new Error('Trop de tentatives. Patientez une minute.')
  if(res.status >= 500) return new Error(data?.message && !/server error/i.test(data.message) ? `Erreur du serveur : ${data.message}` : 'Erreur du serveur. Consultez storage/logs/laravel.log.')
  return new Error(data?.message || fallback)
}

async function post(path, body){
  try {
    return await fetch(API_BASE + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    })
  } catch {
    return null
  }
}

export function setToken(t){
  if(t) localStorage.setItem(TOKEN_KEY, t)
  else localStorage.removeItem(TOKEN_KEY)
}

export function getToken(){
  return localStorage.getItem(TOKEN_KEY)
}

export async function authFetch(path, opts = {}){
  const token = getToken()
  const headers = Object.assign({}, opts.headers || {})
  headers['Accept'] = 'application/json'
  if(token) headers['Authorization'] = 'Bearer ' + token
  return fetch(API_BASE + path, Object.assign({}, opts, { headers }))
}

export async function login(email, password){
  const res = await post('/api/login', { email, password })
  if(!res?.ok) throw await failure(res, 'Email ou mot de passe incorrect.')
  const data = await res.json()
  setToken(data.token)
  return data
}

export async function register(name, email, password, password_confirmation){
  const res = await post('/api/register', { name, email, password, password_confirmation })
  if(!res?.ok) throw await failure(res, "Erreur lors de l'inscription.")
  const data = await res.json()
  setToken(data.token)
  return data
}

export async function assignRole(userId, role){
  const res = await authFetch(`/api/users/${userId}/role`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role })
  })
  if(!res.ok) throw await failure(res, "Erreur lors de l'attribution du rôle")
  return await res.json()
}

export async function deleteUser(userId){
  const res = await authFetch(`/api/users/${userId}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
  })
  if(!res.ok) throw await failure(res, 'Impossible de supprimer cet utilisateur')
  return await res.json()
}

export async function logout(){
  try { await authFetch('/api/logout', { method: 'POST' }) } catch { /* déjà hors ligne */ }
  setToken(null)
}

/** Relit le compte connecté (rôle à jour). */
export async function me(){
  const res = await authFetch('/api/user')
  if(!res.ok) throw await failure(res, 'Session expirée')
  return res.json()
}
