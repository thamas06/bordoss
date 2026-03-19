import React, { useState, useEffect, lazy, Suspense } from 'react'
import { Routes, Route, Link, useNavigate } from 'react-router-dom'
import { initDemoData, getEmployees, getProducts } from './utils/storage'
import { getToken, setToken, authFetch } from './utils/api'
import ProtectedRoute from './components/ProtectedRoute'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import Register from './pages/Register'

// Lazy load les pages lourdes
const Admin = lazy(() => import('./pages/Admin'))
const Manager = lazy(() => import('./pages/Manager'))
const Cashier = lazy(() => import('./pages/Cashier'))

export default function App(){
  const [role, setRole] = useState(null)
  const [employees, setEmployees] = useState([])
  const [isAuthed, setIsAuthed] = useState(!!getToken())
  const [currentUser, setCurrentUser] = useState(null)
  const [loadingAuth, setLoadingAuth] = useState(true)
  const navigate = useNavigate()

  useEffect(()=>{
    initDemoData()
    async function load(){
      setEmployees(await getEmployees())
      const token = getToken()
      if(token){
        try {
          const res = await authFetch('/api/user')
          if (!res.ok) {
            // Token may be invalid/expired; clear it and force login
            setToken(null)
            setCurrentUser(null)
            setRole(null)
            setIsAuthed(false)
            return
          }
          const u = await res.json()
          setCurrentUser(u)
          if(u && u.role) setRole(u.role)
          setIsAuthed(true)
        } catch(e) {
          console.warn('Failed to load current user', e)
          setToken(null)
          setCurrentUser(null)
          setRole(null)
          setIsAuthed(false)
        }
      } else {
        setCurrentUser(null)
        setRole(null)
        setIsAuthed(false)
      }
      setLoadingAuth(false)
    }
    load()
  }, [])

  function handleLogout(){
    setToken(null)
    setIsAuthed(false)
    setCurrentUser(null)
    navigate('/')
  }

  function getLandingForRole(role){
    switch(role){
      case 'admin': return '/admin'
      case 'manager': return '/manager'
      case 'caissier': return '/caissier'
      default: return '/'
    }
  }

  async function handleLogin(data){
    setIsAuthed(true)
    setEmployees(await getEmployees())
    if(data && data.user){ setCurrentUser(data.user); if(data.user.role) setRole(data.user.role) }
    setLoadingAuth(false)
    navigate(getLandingForRole(data?.user?.role))
  }

  async function handleRegister(data){
    setIsAuthed(true)
    setEmployees(await getEmployees())
    if(data && data.user){ setCurrentUser(data.user); if(data.user.role) setRole(data.user.role) }
    setLoadingAuth(false)
    navigate(getLandingForRole(data?.user?.role))
  }

  return (
    <div className="container">
      <header style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <h1>Gestion de caisse</h1>
      </header>

      <nav style={{marginTop:12}}>
        <Link to="/" className="btn">Tableau de bord</Link> {' '}
        {(role === 'admin') && (
          <>
            <Link to="/admin" className="btn secondary">Admin</Link> {' '}
            <Link to="/manager" className="btn secondary">Manager</Link> {' '}
            <Link to="/caissier" className="btn secondary">Caissier</Link>
          </>
        )}
        {(role === 'manager') && (
          <>
            <Link to="/manager" className="btn secondary">Manager</Link> {' '}
            <Link to="/caissier" className="btn secondary">Caissier</Link>
          </>
        )}
        {(role === 'caissier') && (
          <Link to="/caissier" className="btn secondary">Caissier</Link>
        )}
        {isAuthed ? <button className="btn" onClick={handleLogout} style={{marginLeft:8}}>Logout</button> : <Link to="/login" className="btn" style={{marginLeft:8}}>Login</Link>}
      </nav>

      <main style={{marginTop:16}}>
        {loadingAuth ? (
          <div>Chargement...</div>
        ) : (
          <Routes>
            <Route path="/" element={<Dashboard currentUser={currentUser} />} />
            <Route path="/login" element={<Login onLogin={handleLogin} />} />
            <Route path="/register" element={<Register onRegister={handleRegister} />} />
            <Route path="/admin" element={<ProtectedRoute currentUser={currentUser} allowedRoles={[ 'admin' ]}><Suspense fallback={<div>Chargement...</div>}><Admin role={role} employees={employees} currentUser={currentUser} /></Suspense></ProtectedRoute>} />
            <Route path="/manager" element={<ProtectedRoute currentUser={currentUser} allowedRoles={[ 'admin', 'manager' ]}><Suspense fallback={<div>Chargement...</div>}><Manager role={role} employees={employees} currentUser={currentUser} /></Suspense></ProtectedRoute>} />
            <Route path="/caissier" element={<ProtectedRoute currentUser={currentUser} allowedRoles={[ 'admin', 'manager', 'caissier' ]}><Suspense fallback={<div>Chargement...</div>}><Cashier currentUser={currentUser} /></Suspense></ProtectedRoute>} />
          </Routes>
        )}
      </main>
    </div>
  )
}
