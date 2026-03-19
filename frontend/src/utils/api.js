const TOKEN_KEY = 'gd_api_token'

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
  if(token) headers['Authorization'] = 'Bearer ' + token
  return fetch(path, Object.assign({}, opts, { headers }))
}

// Safe JSON parser - handles non-JSON responses
async function safeParseJson(res) {
  try {
    const contentType = res.headers.get('content-type')
    console.log('Response Content-Type:', contentType)
    
    let data = null
    
    if (contentType && contentType.includes('application/json')) {
      data = await res.json()
    } else {
      const text = await res.text()
      console.warn('Non-JSON response received:', text.substring(0, 500))
      
      // Try to parse as JSON anyway
      if (text.startsWith('{')) {
        try {
          data = JSON.parse(text)
        } catch(parseErr) {
          console.error('Failed to parse JSON:', parseErr)
          data = { message: 'Erreur serveur: réponse invalide', raw: text }
        }
      } else {
        data = { message: 'Erreur serveur: réponse invalide', raw: text }
      }
    }
    
    return data || { message: 'Pas de réponse du serveur' }
  } catch(e) {
    console.error('Critical error parsing response:', e.message)
    return { 
      message: `Erreur serveur: ${e.message}`,
      error: e.name
    }
  }
}

export async function login(email, password){
  try {
    const res = await fetch('/api/login', { 
      method: 'POST', 
      headers: {'Content-Type':'application/json'}, 
      body: JSON.stringify({ email, password }) 
    })
    
    const data = await safeParseJson(res)
    
    if(!res.ok) {
      throw new Error(data.message || data.errors?.email?.[0] || 'Email ou mot de passe incorrect')
    }
    
    if(data.token) {
      setToken(data.token)
    }
    return data
  } catch(err) {
    console.error('Login error:', err)
    throw new Error(err.message || 'Erreur de connexion')
  }
}

export async function register(name, email, password, password_confirmation){
  try {
    console.log('🔄 Envoi de l\'inscription...')
    const res = await fetch('/api/register', { 
      method: 'POST', 
      headers: {'Content-Type':'application/json'}, 
      body: JSON.stringify({ name, email, password, password_confirmation }) 
    })
    
    console.log(`📊 Response status: ${res.status}`)
    
    const data = await safeParseJson(res)
    console.log('✓ JSON parsing successful:', data)
    
    if(!res.ok){
      // Handle Laravel validation errors
      if(data.errors){
        const errorMessages = Object.values(data.errors).flat().join(', ')
        const finalError = errorMessages || data.message || 'Erreur lors de l\'inscription'
        console.error('Validation error:', finalError)
        throw new Error(finalError)
      }
      const finalError = data.message || 'Erreur lors de l\'inscription. Vérifiez que le serveur fonctionne.'
      console.error('API error:', finalError)
      throw new Error(finalError)
    }
    
    if(data.token) {
      console.log('✓ Token reçu, sauvegarde...')
      setToken(data.token)
    }
    console.log('✓ Inscription réussie!')
    return data
  } catch(err) {
    console.error('❌ Register error:', err.message || err)
    throw new Error(err.message || 'Erreur lors de l\'inscription')
  }
}

export async function assignRole(userId, role){
  const res = await authFetch(`/api/users/${userId}/role`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ role }) })
  if(!res.ok) throw new Error('Role assignment failed')
  return await res.json()
}

export async function logout(){
  await authFetch('/api/logout', { method: 'POST' })
  setToken(null)
}
