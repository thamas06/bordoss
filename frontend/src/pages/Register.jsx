import React, { useState } from 'react'
import { register } from '../utils/api'

export default function Register({ onRegister }){
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')

  async function handleSubmit(e){
    e.preventDefault()
    try{
      const data = await register(name, email, password, passwordConfirm)
      onRegister && onRegister(data)
    }catch(err){
      alert(err.message || 'Erreur lors de l\'inscription')
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{maxWidth:360}}>
      <h3>Inscription</h3>
      <label>Nom</label>
      <input value={name} onChange={e=>setName(e.target.value)} />
      <label>Email</label>
      <input value={email} onChange={e=>setEmail(e.target.value)} />
      <label>Mot de passe</label>
      <input type="password" value={password} onChange={e=>setPassword(e.target.value)} />
      <label>Confirmer mot de passe</label>
      <input type="password" value={passwordConfirm} onChange={e=>setPasswordConfirm(e.target.value)} />
      <div style={{marginTop:8}}>
        <button className="btn">S'inscrire</button>
      </div>
    </form>
  )
}
