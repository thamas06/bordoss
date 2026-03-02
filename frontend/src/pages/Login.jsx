import React, { useState } from 'react'
import { login } from '../utils/api'

export default function Login({ onLogin }){
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function handleSubmit(e){
    e.preventDefault()
    try{
      const data = await login(email,password)
      onLogin && onLogin(data)
    }catch(err){
      alert('Échec de connexion')
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{maxWidth:360}}>
      <h3>Connexion</h3>
      <label>Email</label>
      <input value={email} onChange={e=>setEmail(e.target.value)} />
      <label>Mot de passe</label>
      <input type="password" value={password} onChange={e=>setPassword(e.target.value)} />
      <div style={{marginTop:8}}>
        <button className="btn">Se connecter</button>
      </div>
    </form>
  )
}
