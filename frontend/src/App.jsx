import React, { useState, useEffect } from 'react'
import { Routes, Route, Link, useNavigate } from 'react-router-dom'
import Admin from './pages/Admin'
import Manager from './pages/Manager'
import Cashier from './pages/Cashier'
import Login from './pages/Login'
import Register from './pages/Register'
import { initDemoData, getEmployees, getProducts } from './utils/storage'
import { getToken, setToken, authFetch } from './utils/api'

export default function App(){
  const [role, setRole] = useState('admin')
  const [employees, setEmployees] = useState([])
  const [isAuthed, setIsAuthed] = useState(!!getToken())
  const [currentUser, setCurrentUser] = useState(null)
  const navigate = useNavigate()

  useEffect(()=>{
    initDemoData()
    async function load(){
      setEmployees(await getEmployees())
    }
    load()
    // if token present, fetch current user
    if(getToken()){
      authFetch('/api/user').then(r=>r.json()).then(u=>{ setCurrentUser(u); if(u && u.role) setRole(u.role) }).catch(()=>{})
    }
  },[])

  function handleLogout(){
    setToken(null)
    setIsAuthed(false)
    setCurrentUser(null)
    navigate('/')
  }

  async function handleLogin(data){
    setIsAuthed(true)
    // refresh employees from API
    setEmployees(await getEmployees())
    if(data && data.user){ setCurrentUser(data.user); if(data.user.role) setRole(data.user.role) }
    navigate('/admin')
  }

  async function handleRegister(data){
    setIsAuthed(true)
    setEmployees(await getEmployees())
    if(data && data.user){ setCurrentUser(data.user); if(data.user.role) setRole(data.user.role) }
    navigate('/admin')
  }

  return (
    <div className="container">
      <header style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <h1>Gestion de caisse</h1>
        <div>
          <label>Role</label>
          <select value={role} onChange={e=>setRole(e.target.value)}>
            <option value="admin">Admin</option>
            <option value="manager">Manager</option>
            <option value="caissier">Caissier</option>
          </select>
        </div>
      </header>

      <nav style={{marginTop:12}}>
        <Link to="/" className="btn">Accueil</Link> {' '}
        <Link to="/admin" className="btn secondary">Admin</Link> {' '}
        <Link to="/manager" className="btn secondary">Manager</Link> {' '}
        <Link to="/caissier" className="btn secondary">Caissier</Link>
        {isAuthed ? <button className="btn" onClick={handleLogout} style={{marginLeft:8}}>Logout</button> : <Link to="/login" className="btn" style={{marginLeft:8}}>Login</Link>}
      </nav>

      <main style={{marginTop:16}}>
        <Routes>
          <Route path="/" element={<div>Choisissez une vue ci-dessus.</div>} />
          <Route path="/login" element={<Login onLogin={handleLogin} />} />
          <Route path="/register" element={<Register onRegister={handleRegister} />} />
          <Route path="/admin" element={<Admin role={role} employees={employees} currentUser={currentUser} />} />
          <Route path="/manager" element={<Manager role={role} employees={employees} currentUser={currentUser} />} />
          <Route path="/caissier" element={<Cashier role={role} employees={employees} currentUser={currentUser} />} />
        </Routes>
      </main>
    </div>
  )
}
