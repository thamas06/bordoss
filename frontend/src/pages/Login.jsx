import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../utils/api'

export default function Login({ onLogin }){
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e){
    e.preventDefault()
    setError('')
    setLoading(true)
    
    if(!email || !password){
      setError('Email et mot de passe requis')
      setLoading(false)
      return
    }

    try{
      const data = await login(email, password)
      onLogin && onLogin(data)
      navigate('/admin')
    }catch(err){
      setError(err.message || 'Email ou mot de passe incorrect')
    }finally{
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{maxWidth:360}}>
      <h3>Connexion</h3>
      {error && <div style={{color:'red', marginBottom:12, padding:8, backgroundColor:'#ffe6e6', borderRadius:4}}>{error}</div>}
      <label>Email</label>
      <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
      <label>Mot de passe</label>
      <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
      <div style={{marginTop:8}}>
        <button className="btn" type="submit" disabled={loading}>{loading ? 'Chargement...' : 'Se connecter'}</button>
      </div>
      <div style={{marginTop:8}}>
        Pas de compte? <Link to="/register">Inscrivez-vous</Link>
      </div>
    </form>
  )
}
