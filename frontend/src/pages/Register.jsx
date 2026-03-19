import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../utils/api'

export default function Register({ onRegister }){
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e){
    e.preventDefault()
    setError('')
    setLoading(true)
    
    // Validation
    if(!name || !email || !password || !passwordConfirm){
      setError('Tous les champs sont requis')
      setLoading(false)
      return
    }
    
    if(password !== passwordConfirm){
      setError('Les mots de passe ne correspondent pas')
      setLoading(false)
      return
    }
    
    if(password.length < 6){
      setError('Le mot de passe doit avoir au moins 6 caractères')
      setLoading(false)
      return
    }

    try{
      const data = await register(name, email, password, passwordConfirm)
      onRegister && onRegister(data)
      navigate('/admin')
    }catch(err){
      console.error('Registration failed:', err)
      setError(err.message || 'Erreur lors de l\'inscription')
    }finally{
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{maxWidth:360}}>
      <h3>Inscription</h3>
      {error && <div style={{color:'red', marginBottom:12, padding:8, backgroundColor:'#ffe6e6', borderRadius:4}}>{error}</div>}
      <label>Nom</label>
      <input type="text" value={name} onChange={e=>setName(e.target.value)} required />
      <label>Email</label>
      <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
      <label>Mot de passe</label>
      <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
      <label>Confirmer mot de passe</label>
      <input type="password" value={passwordConfirm} onChange={e=>setPasswordConfirm(e.target.value)} required />
      <div style={{marginTop:8}}>
        <button className="btn" type="submit" disabled={loading}>{loading ? 'Chargement...' : 'S\'inscrire'}</button>
      </div>
      <div style={{marginTop:8}}>
        Déjà un compte? <Link to="/login">Connectez-vous</Link>
      </div>
    </form>
  )
}
